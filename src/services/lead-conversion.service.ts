import mongoose, { Types } from "mongoose";

import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { Deal } from "../models/deal.model.js";
import { User } from "../models/user.model.js";
import { TimelineLog } from "../models/timeline-log.model.js";

import { AppError } from "../utils/app-error.js";

import { LeadStatus } from "../constants/lead.constants.js";
import { CustomerStatus } from "../constants/customer.constants.js";
import { DealStage } from "../constants/deal.constants.js";
import { RoleName } from "../constants/role.constants.js";
import { ResourceType } from "../constants/resource.constants.js";

import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

import { getResourceFilter } from "./resource-access.service.js";
import { getUserAccess } from "./rbac.service.js";

import type { AuthUser } from "../types/auth.types.js";
import type { ConvertLeadInput } from "../validators/lead-conversion.validator.js";
import type { LeadConversionResult } from "../types/lead-conversion.types.js";


export async function convertLead(
  leadId: string,
  input: ConvertLeadInput,
  auth: AuthUser
): Promise<LeadConversionResult> {

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.LEADS
  );

  const filter = {
    _id: new Types.ObjectId(leadId),
    ...accessFilter,
  };

  const session = await mongoose.startSession();

  try {

    return await session.withTransaction(async () => {

      const lead = await Lead.findOne(filter)
        .session(session);

      if (!lead) {
        throw new AppError("Lead not found", 404);
      }

      if (lead.status === LeadStatus.CONVERTED) {
        throw new AppError("Lead is already converted", 409);
      }

      if (lead.status !== LeadStatus.QUALIFIED) {
        throw new AppError(
          "Only qualified leads can be converted",
          400
        );
      }

      if (!lead.assignedTo) {
        throw new AppError(
          "Lead must be assigned before conversion",
          400
        );
      }

      const assignee = await User.findOne({
        _id: lead.assignedTo,
        isActive: true,
      })
        .select("_id")
        .session(session)
        .lean();

      if (!assignee) {
        throw new AppError(
          "Assigned sales executive is inactive or unavailable",
          400
        );
      }

      const { roles } = await getUserAccess(
        lead.assignedTo.toString()
      );

      if (!roles.includes(RoleName.SALES_EXECUTIVE)) {
        throw new AppError(
          "Assigned user is not a sales executive",
          400
        );
      }

      const existingCustomer = await Customer.exists({
        leadId: lead._id,
      }).session(session);

      if (existingCustomer) {
        throw new AppError(
          "A customer already exists for this lead",
          409
        );
      }

      const convertedAt = new Date();

      // Create customer from lead information

      const customer = new Customer({
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        address: input.address ?? "",
        leadId: lead._id,
        assignedTo: lead.assignedTo,
        createdBy: auth.sub,
        status: CustomerStatus.ACTIVE,
      });

      await customer.save({ session });

      // Create the initial sales deal

      const deal = new Deal({
        name: input.dealName,
        leadId: lead._id,
        customerId: customer._id,
        assignedTo: lead.assignedTo,
        createdBy: auth.sub,
        value: Types.Decimal128.fromString(input.dealValue),
        probability: input.probability,
        expectedClosingDate: input.expectedClosingDate,
        stage: DealStage.QUALIFICATION,
        description: input.description ?? "",
        lostReason: null,
        closedAt: null,
      });

      await deal.save({ session });

      // Mark lead as converted

      const previousStatus = lead.status;

      lead.status = LeadStatus.CONVERTED;
      lead.convertedAt = convertedAt;

      await lead.save({ session });

      // Record conversion history

      await TimelineLog.insertMany(
        [
          {
            action: TimelineAction.CUSTOMER_CREATED,
            entityType: TimelineEntityType.CUSTOMER,
            entityId: customer._id,
            performedBy: auth.sub,
            previousValue: null,
            newValue: {
              leadId: lead._id.toString(),
              assignedTo: lead.assignedTo.toString(),
              status: customer.status,
            },
          },
          {
            action: TimelineAction.DEAL_CREATED,
            entityType: TimelineEntityType.DEAL,
            entityId: deal._id,
            performedBy: auth.sub,
            previousValue: null,
            newValue: {
              leadId: lead._id.toString(),
              customerId: customer._id.toString(),
              assignedTo: lead.assignedTo.toString(),
              value: deal.value.toString(),
              stage: deal.stage,
            },
          },
          {
            action: TimelineAction.LEAD_CONVERTED,
            entityType: TimelineEntityType.LEAD,
            entityId: lead._id,
            performedBy: auth.sub,
            previousValue: {
              status: previousStatus,
            },
            newValue: {
              status: LeadStatus.CONVERTED,
              customerId: customer._id.toString(),
              dealId: deal._id.toString(),
              convertedAt,
            },
          },
        ],
        { session }
      );

      return {
        leadId: lead._id.toString(),
        customerId: customer._id.toString(),
        dealId: deal._id.toString(),
        status: LeadStatus.CONVERTED,
        convertedAt,
      };

    });

  } finally {
    await session.endSession();
  }
}