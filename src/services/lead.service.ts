import mongoose, { Types } from "mongoose";
import type { PipelineStage } from "mongoose";

import { Lead } from "../models/lead.model.js";
import { User } from "../models/user.model.js";
import { TimelineLog } from "../models/timeline-log.model.js";

import { AppError } from "../utils/app-error.js";

import { LeadStatus } from "../constants/lead.constants.js";
import { RoleName } from "../constants/role.constants.js";
import { PermissionName } from "../constants/permission.constants.js";

import {
  ResourceType,
  AccessScope,
} from "../constants/resource.constants.js";

import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

import {
  getAccessScope,
  getResourceFilter,
  getSubordinateIds,
} from "./resource-access.service.js";

import { getUserAccess } from "./rbac.service.js";

import type { AuthUser } from "../types/auth.types.js";

import type {
    AssignLeadInput,
  CreateLeadInput,
  GetLeadsQuery,
  UpdateLeadInput,
  UpdateLeadStatusInput,
} from "../validators/lead.validator.js";

import type {
  LeadResponse,
  LeadListResult,
} from "../types/lead.types.js";
import { Customer } from "../models/customer.model.js";
import { Activity } from "../models/activity.model.js";
import { ActivityEntityType } from "../constants/activity.constants.js";
import { Deal } from "../models/deal.model.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function leadDetailsPipeline(): PipelineStage.FacetPipelineStage[] {
  return [
    {
      $lookup: {
        from: "users",
        localField: "assignedTo",
        foreignField: "_id",
        as: "assignedUser",
      },
    },
    {
      $unwind: {
        path: "$assignedUser",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "createdBy",
        foreignField: "_id",
        as: "createdByUser",
      },
    },
    {
      $unwind: {
        path: "$createdByUser",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        id: { $toString: "$_id" },

        name: 1,
        email: 1,
        phone: 1,
        company: 1,
        source: 1,
        status: 1,
        priority: 1,
        description: 1,

        assignedTo: { $toString: "$assignedTo" },

        assignedUser: {
          $cond: [
            { $ifNull: ["$assignedUser._id", false] },
            {
              id: { $toString: "$assignedUser._id" },
              name: "$assignedUser.name",
              email: "$assignedUser.email",
            },
            null,
          ],
        },

        createdBy: { $toString: "$createdBy" },

        createdByUser: {
          id: { $toString: "$createdByUser._id" },
          name: "$createdByUser.name",
          email: "$createdByUser.email",
        },

        convertedAt: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];
}


export async function getLeadById(
  leadId: string,
  auth: AuthUser
): Promise<LeadResponse> {

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.LEADS
  );

  const leads = await Lead.aggregate<LeadResponse>([
    {
      $match: {
        _id: new Types.ObjectId(leadId),
        ...accessFilter,
      },
    },
    ...leadDetailsPipeline(),
  ]);

  if (!leads[0]) {
    throw new AppError("Lead not found", 404);
  }

  return leads[0];
}


async function validateAssignee(
  assignedTo: string,
  auth: AuthUser
): Promise<void> {

  const scope = getAccessScope(
    auth,
    ResourceType.LEADS
  );

  const assignee = await User.findOne({
    _id: assignedTo,
    isActive: true,
  }).select("_id").lean();

  if (!assignee) {
    throw new AppError(
      "Assigned user not found or inactive",
      400
    );
  }

  const { roles } = await getUserAccess(assignedTo);

  if (!roles.includes(RoleName.SALES_EXECUTIVE)) {
    throw new AppError(
      "Lead must be assigned to a sales executive",
      400
    );
  }

  if (scope === AccessScope.TEAM) {

    const subordinateIds = await getSubordinateIds(auth.sub);

    const belongsToTeam = subordinateIds.some(
      id => id.equals(assignee._id)
    );

    if (!belongsToTeam) {
      throw new AppError(
        "Cannot assign lead outside your team",
        403
      );
    }
  }

  if (
    scope === AccessScope.OWN &&
    !assignee._id.equals(auth.sub)
  ) {
    throw new AppError(
      "Cannot assign lead to another user",
      403
    );
  }
}


export async function createLead(
  input: CreateLeadInput,
  auth: AuthUser
): Promise<LeadResponse> {

  const scope = getAccessScope(
    auth,
    ResourceType.LEADS
  );

  let assignedTo = input.assignedTo ?? null;

  if (scope === AccessScope.OWN) {

    if (
      assignedTo &&
      !new Types.ObjectId(assignedTo).equals(auth.sub)
    ) {
      throw new AppError(
        "Cannot assign lead to another user",
        403
      );
    }

    assignedTo = auth.sub;
  }

  if (assignedTo) {

    const isSelfAssignment =
      new Types.ObjectId(assignedTo).equals(auth.sub);

    if (
      !isSelfAssignment &&
      !auth.permissions.includes(PermissionName.LEADS_ASSIGN)
    ) {
      throw new AppError(
        "Insufficient permission to assign leads",
        403
      );
    }

    await validateAssignee(assignedTo, auth);
  }

  const leadId = new Types.ObjectId();

  const session = await mongoose.startSession();

  try {

    await session.withTransaction(async () => {

      await Lead.create(
        [
          {
            _id: leadId,
            ...input,
            assignedTo,
            createdBy: auth.sub,
            status: LeadStatus.NEW,
            convertedAt: null,
          },
        ],
        { session }
      );

      await TimelineLog.create(
        [
          {
            action: TimelineAction.LEAD_CREATED,
            entityType: TimelineEntityType.LEAD,
            entityId: leadId,
            performedBy: auth.sub,
            previousValue: null,
            newValue: {
              name: input.name,
              status: LeadStatus.NEW,
              priority: input.priority,
              assignedTo,
            },
          },
        ],
        { session }
      );

      if (assignedTo) {

        await TimelineLog.create(
          [
            {
              action: TimelineAction.LEAD_ASSIGNED,
              entityType: TimelineEntityType.LEAD,
              entityId: leadId,
              performedBy: auth.sub,
              previousValue: null,
              newValue: {
                assignedTo,
              },
            },
          ],
          { session }
        );
      }
    });

  } finally {
    await session.endSession();
  }

  return getLeadById(leadId.toString(), auth);
}

export async function getLeads(
  query: GetLeadsQuery,
  auth: AuthUser
): Promise<LeadListResult> {

  const {
    page,
    limit,
    search,
    status,
    source,
    priority,
    assignedTo,
    fromDate,
    toDate,
    sortBy,
    sortOrder,
  } = query;

  const skip = (page - 1) * limit;

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.LEADS
  );

  const match: Record<string, unknown> = {};

  if (status) {
    match.status = status;
  }

  if (source) {
    match.source = source;
  }

  if (priority) {
    match.priority = priority;
  }

  if (assignedTo) {
    match.assignedTo = new Types.ObjectId(assignedTo);
  }

  if (search) {

    const searchRegex = new RegExp(
      escapeRegex(search),
      "i"
    );

    match.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { company: searchRegex },
    ];
  }

  if (fromDate || toDate) {

    const dateFilter: Record<string, Date> = {};

    if (fromDate) {
      dateFilter.$gte = fromDate;
    }

    if (toDate) {

      const endDate = new Date(toDate);

      endDate.setUTCDate(endDate.getUTCDate() + 1);

      dateFilter.$lt = endDate;
    }

    match.createdAt = dateFilter;
  }

  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const result = await Lead.aggregate<{
    leads: LeadResponse[];
    metadata: { total: number }[];
  }>([
    {
      $match: {
        $and: [
          accessFilter,
          match,
        ],
      },
    },
    {
      $sort: {
        [sortBy]: sortDirection,
        _id: sortDirection,
      },
    },
    {
      $facet: {
        leads: [
          { $skip: skip },
          { $limit: limit },
          ...leadDetailsPipeline(),
        ],
        metadata: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const leads = result[0]?.leads ?? [];
  const total = result[0]?.metadata[0]?.total ?? 0;

  return {
    leads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateLead(
  leadId: string,
  input: UpdateLeadInput,
  auth: AuthUser
): Promise<LeadResponse> {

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

    await session.withTransaction(async () => {

      const lead = await Lead.findOne(filter)
        .session(session);

      if (!lead) {
        throw new AppError("Lead not found", 404);
      }

      const previousPriority = lead.priority;

      lead.set(input);

      await lead.save({ session });

      if (previousPriority !== lead.priority) {

        await TimelineLog.create(
          [
            {
              action: TimelineAction.LEAD_PRIORITY_CHANGED,
              entityType: TimelineEntityType.LEAD,
              entityId: lead._id,
              performedBy: auth.sub,
              previousValue: {
                priority: previousPriority,
              },
              newValue: {
                priority: lead.priority,
              },
            },
          ],
          { session }
        );
      }
    });

  } finally {
    await session.endSession();
  }

  return getLeadById(leadId, auth);
}


export async function updateLeadStatus(
  leadId: string,
  input: UpdateLeadStatusInput,
  auth: AuthUser
): Promise<LeadResponse> {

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

    await session.withTransaction(async () => {

      const lead = await Lead.findOne(filter)
        .session(session);

      if (!lead) {
        throw new AppError("Lead not found", 404);
      }

      if (lead.status === input.status) {
        return;
      }

      if (lead.status === LeadStatus.CONVERTED) {
        throw new AppError(
          "Cannot change the status of a converted lead",
          400
        );
      }

      const previousStatus = lead.status;

      lead.status = input.status;

      await lead.save({ session });

      await TimelineLog.create(
        [
          {
            action: TimelineAction.LEAD_STATUS_CHANGED,
            entityType: TimelineEntityType.LEAD,
            entityId: lead._id,
            performedBy: auth.sub,
            previousValue: {
              status: previousStatus,
            },
            newValue: {
              status: lead.status,
            },
          },
        ],
        { session }
      );
    });

  } finally {
    await session.endSession();
  }

  return getLeadById(leadId, auth);
}

export async function assignLead(
  leadId: string,
  input: AssignLeadInput,
  auth: AuthUser
): Promise<LeadResponse> {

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

    await session.withTransaction(async () => {

      const lead = await Lead.findOne(filter)
        .session(session);

      if (!lead) {
        throw new AppError("Lead not found", 404);
      }

      if (lead.status === LeadStatus.CONVERTED) {
        throw new AppError(
          "Cannot reassign a converted lead",
          400
        );
      }

      await validateAssignee(input.assignedTo, auth);

      const assignedTo = new Types.ObjectId(
        input.assignedTo
      );

      if (lead.assignedTo?.equals(assignedTo)) {
        return;
      }

      const previousAssignee = lead.assignedTo;

      lead.assignedTo = assignedTo;

      await lead.save({ session });

      await TimelineLog.create(
        [
          {
            action: previousAssignee
              ? TimelineAction.LEAD_REASSIGNED
              : TimelineAction.LEAD_ASSIGNED,

            entityType: TimelineEntityType.LEAD,
            entityId: lead._id,
            performedBy: auth.sub,

            previousValue: {
              assignedTo:
                previousAssignee?.toString() ?? null,
            },

            newValue: {
              assignedTo: assignedTo.toString(),
            },
          },
        ],
        { session }
      );
    });

  } finally {
    await session.endSession();
  }

  return getLeadById(leadId, auth);
}

export async function deleteLead(
  leadId: string,
  auth: AuthUser
): Promise<void> {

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

    await session.withTransaction(async () => {

      const lead = await Lead.findOne(filter)
        .session(session);

      if (!lead) {
        throw new AppError("Lead not found", 404);
      }

      if (lead.status === LeadStatus.CONVERTED) {
        throw new AppError(
          "Cannot delete a converted lead",
          409
        );
      }

      const customer = await Customer.exists({
        leadId: lead._id,
      }).session(session);

      const deal = await Deal.exists({
        leadId: lead._id,
      }).session(session);

      const activity = await Activity.exists({
        relatedEntityType: ActivityEntityType.LEAD,
        relatedEntityId: lead._id,
      }).session(session);

      if (customer || deal || activity) {
        throw new AppError(
          "Cannot delete lead with associated records",
          409
        );
      }

      await TimelineLog.deleteMany(
        {
          entityType: TimelineEntityType.LEAD,
          entityId: lead._id,
        },
        { session }
      );

      await Lead.deleteOne(
        filter,
        { session }
      );
    });

  } finally {
    await session.endSession();
  }
}