import mongoose, { Types } from "mongoose";
import type { PipelineStage } from "mongoose";

import { Customer } from "../models/customer.model.js";
import { User } from "../models/user.model.js";
import { Lead } from "../models/lead.model.js";
import { Deal } from "../models/deal.model.js";
import { TimelineLog } from "../models/timeline-log.model.js";

import { AppError } from "../utils/app-error.js";

import { CustomerStatus } from "../constants/customer.constants.js";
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

import { Activity } from "../models/activity.model.js";
import { ActivityEntityType } from "../constants/activity.constants.js";

import type {
  CustomerResponse,
  CustomerDetailsResponse,
  CustomerLead,
  CustomerDeal,
  CustomerListResult,
} from "../types/customer.types.js";

import type {
  CreateCustomerInput,
  GetCustomersQuery,
  UpdateCustomerInput,
} from "../validators/customer.validator.js";

function customerDetailsPipeline(): PipelineStage.FacetPipelineStage[] {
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
        address: 1,
        status: 1,

        leadId: { $toString: "$leadId" },

        assignedTo: { $toString: "$assignedTo" },

        assignedUser: {
          id: { $toString: "$assignedUser._id" },
          name: "$assignedUser.name",
          email: "$assignedUser.email",
        },

        createdBy: { $toString: "$createdBy" },

        createdByUser: {
          id: { $toString: "$createdByUser._id" },
          name: "$createdByUser.name",
          email: "$createdByUser.email",
        },

        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];
}

async function validateAssignee(
  assignedTo: string,
  auth: AuthUser
): Promise<void> {
  const scope = getAccessScope(
    auth,
    ResourceType.CUSTOMERS
  );

  const assignee = await User.findOne({
    _id: assignedTo,
    isActive: true,
  })
    .select("_id")
    .lean();

  if (!assignee) {
    throw new AppError(
      "Assigned user not found or inactive",
      400
    );
  }

  const { roles } = await getUserAccess(assignedTo);

  if (!roles.includes(RoleName.SALES_EXECUTIVE)) {
    throw new AppError(
      "Customer must be assigned to a sales executive",
      400
    );
  }

  if (scope === AccessScope.TEAM) {
    const subordinateIds = await getSubordinateIds(auth.sub);

    const belongsToTeam = subordinateIds.some((id) =>
      id.equals(assignee._id)
    );

    if (!belongsToTeam) {
      throw new AppError(
        "Cannot assign customer outside your team",
        403
      );
    }
  }

  if (
    scope === AccessScope.OWN &&
    !assignee._id.equals(auth.sub)
  ) {
    throw new AppError(
      "Cannot assign customer to another user",
      403
    );
  }
}

async function findCustomer(
  customerId: string,
  auth: AuthUser
): Promise<CustomerResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.CUSTOMERS
  );

  const customers = await Customer.aggregate<CustomerResponse>([
    {
      $match: {
        _id: new Types.ObjectId(customerId),
        ...accessFilter,
      },
    },
    ...customerDetailsPipeline(),
  ]);

  if (!customers[0]) {
    throw new AppError("Customer not found", 404);
  }

  return customers[0];
}

export async function createCustomer(
  input: CreateCustomerInput,
  auth: AuthUser
): Promise<CustomerResponse> {
  const scope = getAccessScope(
    auth,
    ResourceType.CUSTOMERS
  );

  let assignedTo = input.assignedTo;

  if (scope === AccessScope.OWN) {
    if (
      assignedTo &&
      !new Types.ObjectId(assignedTo).equals(auth.sub)
    ) {
      throw new AppError(
        "Cannot assign customer to another user",
        403
      );
    }

    assignedTo = auth.sub;
  }

  if (!assignedTo) {
    throw new AppError(
      "Assigned sales executive is required",
      400
    );
  }

  await validateAssignee(assignedTo, auth);

  const customerId = new Types.ObjectId();
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await Customer.create(
        [
          {
            _id: customerId,
            name: input.name,
            email: input.email,
            phone: input.phone,
            company: input.company ?? "",
            address: input.address ?? "",
            assignedTo,
            createdBy: auth.sub,
            leadId: null,
            status: CustomerStatus.ACTIVE,
          },
        ],
        { session }
      );

      await TimelineLog.create(
        [
          {
            action: TimelineAction.CUSTOMER_CREATED,
            entityType: TimelineEntityType.CUSTOMER,
            entityId: customerId,
            performedBy: auth.sub,
            previousValue: null,
            newValue: {
              name: input.name,
              assignedTo,
              status: CustomerStatus.ACTIVE,
              leadId: null,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findCustomer(customerId.toString(), auth);
}



export async function getCustomerById(
  customerId: string,
  auth: AuthUser
): Promise<CustomerDetailsResponse> {
  const customer = await findCustomer(customerId, auth);

  let originalLead: CustomerLead | null = null;
  let deals: CustomerDeal[] = [];

  if (
    customer.leadId &&
    auth.permissions.includes(PermissionName.LEADS_READ)
  ) {
    const leadAccessFilter = await getResourceFilter(
      auth,
      ResourceType.LEADS
    );

    const leads = await Lead.aggregate<CustomerLead>([
      {
        $match: {
          _id: new Types.ObjectId(customer.leadId),
          ...leadAccessFilter,
        },
      },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          name: 1,
          status: 1,
        },
      },
    ]);

    originalLead = leads[0] ?? null;
  }

  if (
    auth.permissions.includes(PermissionName.DEALS_READ)
  ) {
    const dealAccessFilter = await getResourceFilter(
      auth,
      ResourceType.DEALS
    );

    deals = await Deal.aggregate<CustomerDeal>([
      {
        $match: {
          customerId: new Types.ObjectId(customerId),
          ...dealAccessFilter,
        },
      },
      {
        $sort: {
          createdAt: -1,
          _id: -1,
        },
      },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          name: 1,
          value: { $toString: "$value" },
          stage: 1,
          probability: 1,
          expectedClosingDate: 1,
        },
      },
    ]);
  }

  return {
    ...customer,
    originalLead,
    deals,
  };
}

export async function getCustomers(
  query: GetCustomersQuery,
  auth: AuthUser
): Promise<CustomerListResult> {
  const {
    page,
    limit,
    search,
    status,
    assignedTo,
    leadId,
    fromDate,
    toDate,
    sortBy,
    sortOrder,
  } = query;

  const skip = (page - 1) * limit;

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.CUSTOMERS
  );

  const match: Record<string, unknown> = {};

  if (status) {
    match.status = status;
  }

  if (assignedTo) {
    match.assignedTo = new Types.ObjectId(assignedTo);
  }

  if (leadId) {
    match.leadId = new Types.ObjectId(leadId);
  }

  if (search) {
    const escapedSearch = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const regex = new RegExp(escapedSearch, "i");

    match.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { company: regex },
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

  const result = await Customer.aggregate<{
    customers: CustomerResponse[];
    metadata: { total: number }[];
  }>([
    {
      $match: {
        $and: [accessFilter, match],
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
        customers: [
          { $skip: skip },
          { $limit: limit },
          ...customerDetailsPipeline(),
        ],
        metadata: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const customers = result[0]?.customers ?? [];
  const total = result[0]?.metadata[0]?.total ?? 0;

  return {
    customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}


export async function updateCustomer(
  customerId: string,
  input: UpdateCustomerInput,
  auth: AuthUser
): Promise<CustomerResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.CUSTOMERS
  );

  const filter = {
    _id: new Types.ObjectId(customerId),
    ...accessFilter,
  };

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const customer = await Customer.findOne(filter)
        .session(session);

      if (!customer) {
        throw new AppError("Customer not found", 404);
      }

      const previousValue: Record<string, unknown> = {};
      const newValue: Record<string, unknown> = {};

      for (const [field, value] of Object.entries(input)) {
        const currentValue = customer.get(field);

        if (currentValue !== value) {
          previousValue[field] = currentValue;
          newValue[field] = value;
        }
      }

      if (Object.keys(newValue).length === 0) {
        return;
      }

      customer.set(newValue);

      await customer.save({ session });

      await TimelineLog.create(
        [
          {
            action: TimelineAction.CUSTOMER_UPDATED,
            entityType: TimelineEntityType.CUSTOMER,
            entityId: customer._id,
            performedBy: auth.sub,
            previousValue,
            newValue,
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findCustomer(customerId, auth);
}


export async function deleteCustomer(
  customerId: string,
  auth: AuthUser
): Promise<void> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.CUSTOMERS
  );

  const filter = {
    _id: new Types.ObjectId(customerId),
    ...accessFilter,
  };

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const customer = await Customer.findOne(filter)
        .session(session);

      if (!customer) {
        throw new AppError("Customer not found", 404);
      }

      if (customer.leadId) {
        throw new AppError(
          "Customer created through lead conversion cannot be deleted",
          409
        );
      }

      const existingDeal = await Deal.exists({
        customerId: customer._id,
      }).session(session);

      if (existingDeal) {
        throw new AppError(
          "Customer associated with deals cannot be deleted",
          409
        );
      }

      const existingActivity = await Activity.exists({
        relatedEntityType: ActivityEntityType.CUSTOMER,
        relatedEntityId: customer._id,
      }).session(session);

      if (existingActivity) {
        throw new AppError(
          "Customer associated with activities cannot be deleted",
          409
        );
      }

      await TimelineLog.deleteMany(
        {
          entityType: TimelineEntityType.CUSTOMER,
          entityId: customer._id,
        },
        { session }
      );

      await Customer.deleteOne(filter, { session });
    });
  } finally {
    await session.endSession();
  }
}