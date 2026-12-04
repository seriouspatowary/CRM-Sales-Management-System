import mongoose, { Types } from "mongoose";
import type { PipelineStage } from "mongoose";

import { Deal } from "../models/deal.model.js";
import { Customer } from "../models/customer.model.js";
import { Lead } from "../models/lead.model.js";
import { User } from "../models/user.model.js";

import { TimelineLog } from "../models/timeline-log.model.js";

import { AppError } from "../utils/app-error.js";

import {
  DealStage,
  CLOSED_DEAL_STAGES,
  DEAL_STAGE_TRANSITIONS,
} from "../constants/deal.constants.js";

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

import type {
  CreateDealInput,
  UpdateDealInput,
  UpdateDealStageInput,
  AssignDealInput,
  GetDealsQuery,
} from "../validators/deal.validator.js";

import type {
  DealResponse,
  DealDetailsResponse,
  DealListResult,
  DealCustomer,
  DealLead,
} from "../types/deal.types.js";


function dealDetailsPipeline(): PipelineStage.FacetPipelineStage[] {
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

        customerId: { $toString: "$customerId" },

        leadId: { $toString: "$leadId" },

        assignedTo: { $toString: "$assignedTo" },

        assignedUser: {
          id: { $toString: "$assignedUser._id" },
          name: "$assignedUser.name",
          email: "$assignedUser.email",
        },

        value: { $toString: "$value" },

        probability: 1,

        expectedRevenue: {
          $toString: {
            $round: [
              {
                $divide: [
                  {
                    $multiply: [
                      "$value",
                      { $toDecimal: "$probability" },
                    ],
                  },
                  Types.Decimal128.fromString("100"),
                ],
              },
              2,
            ],
          },
        },

        expectedClosingDate: 1,

        stage: 1,

        status: {
          $cond: [
            { $in: ["$stage", CLOSED_DEAL_STAGES] },
            "$stage",
            "OPEN",
          ],
        },

        description: 1,
        lostReason: 1,
        closedAt: 1,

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
  const scope = getAccessScope(auth, ResourceType.DEALS);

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

  const access = await getUserAccess(
    assignee._id.toString()
  );

  if (!access.roles.includes(RoleName.SALES_EXECUTIVE)) {
    throw new AppError(
      "Deal must be assigned to a sales executive",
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
        "Cannot assign deal outside your team",
        403
      );
    }
  }

  if (
    scope === AccessScope.OWN &&
    assignee._id.toString() !== auth.sub
  ) {
    throw new AppError(
      "Cannot assign deal to another user",
      403
    );
  }
}

async function validateCustomer(
  customerId: string,
  auth: AuthUser,
  session: mongoose.ClientSession
) {
  if (!auth.permissions.includes(PermissionName.CUSTOMERS_READ)) {
    throw new AppError("Customer access denied", 403);
  }

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.CUSTOMERS
  );

  const customer = await Customer.findOne({
    ...accessFilter,
    _id: new Types.ObjectId(customerId),
  }).session(session);

  if (!customer) {
    throw new AppError("Customer not found", 404);
  }

  if (customer.status !== CustomerStatus.ACTIVE) {
    throw new AppError(
      "Cannot create a deal for an inactive customer",
      400
    );
  }

  return customer;
}

async function findDeal(
  dealId: string,
  auth: AuthUser
): Promise<DealResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.DEALS
  );

  const deals = await Deal.aggregate<DealResponse>([
    {
      $match: {
        ...accessFilter,
        _id: new Types.ObjectId(dealId),
      },
    },
    ...dealDetailsPipeline(),
  ]);

  if (!deals.length) {
    throw new AppError("Deal not found", 404);
  }

  return deals[0];
}


export async function createDeal(
  input: CreateDealInput,
  auth: AuthUser
): Promise<DealResponse> {
  const scope = getAccessScope(auth, ResourceType.DEALS);

  let assignedTo = input.assignedTo;

  if (scope === AccessScope.OWN) {
    if (assignedTo && assignedTo !== auth.sub) {
      throw new AppError(
        "Cannot assign deal to another user",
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

  const dealId = new Types.ObjectId();

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const customer = await validateCustomer(
        input.customerId,
        auth,
        session
      );

      if (!customer.assignedTo.equals(assignedTo)) {
        throw new AppError(
          "Deal must be assigned to the customer's sales executive",
          400
        );
      }

      const [deal] = await Deal.create(
        [
          {
            _id: dealId,

            name: input.name,

            customerId: customer._id,

            leadId: customer.leadId ?? null,

            assignedTo: new Types.ObjectId(assignedTo),

            createdBy: new Types.ObjectId(auth.sub),

            value: Types.Decimal128.fromString(input.value),

            probability: input.probability,

            expectedClosingDate: input.expectedClosingDate,

            stage: DealStage.QUALIFICATION,

            description: input.description ?? "",

            lostReason: null,

            closedAt: null,
          },
        ],
        { session }
      );

      await TimelineLog.create(
        [
          {
            action: TimelineAction.DEAL_CREATED,

            entityType: TimelineEntityType.DEAL,

            entityId: deal._id,

            performedBy: new Types.ObjectId(auth.sub),

            previousValue: null,

            newValue: {
              name: deal.name,
              customerId: deal.customerId.toString(),
              leadId: deal.leadId?.toString() ?? null,
              assignedTo: deal.assignedTo.toString(),
              value: deal.value.toString(),
              probability: deal.probability,
              stage: deal.stage,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findDeal(dealId.toString(), auth);
}

export async function getDeals(
  query: GetDealsQuery,
  auth: AuthUser
): Promise<DealListResult> {
  const {
    page,
    limit,
    search,
    stage,
    status,
    assignedTo,
    customerId,
    leadId,
    minValue,
    maxValue,
    fromDate,
    toDate,
    closingFromDate,
    closingToDate,
    sortBy,
    sortOrder,
  } = query;

  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.DEALS
  );

  const match: Record<string, unknown> = {};

  if (stage) {
    match.stage = stage;
  }

  if (assignedTo) {
    match.assignedTo = new Types.ObjectId(assignedTo);
  }

  if (customerId) {
    match.customerId = new Types.ObjectId(customerId);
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
      { description: regex },
    ];
  }

  if (minValue !== undefined || maxValue !== undefined) {
    const valueFilter: Record<string, unknown> = {};

    if (minValue !== undefined) {
      valueFilter.$gte =
        Types.Decimal128.fromString(minValue);
    }

    if (maxValue !== undefined) {
      valueFilter.$lte =
        Types.Decimal128.fromString(maxValue);
    }

    match.value = valueFilter;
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

  if (closingFromDate || closingToDate) {
    const dateFilter: Record<string, Date> = {};

    if (closingFromDate) {
      dateFilter.$gte = closingFromDate;
    }

    if (closingToDate) {
      const endDate = new Date(closingToDate);
      endDate.setUTCDate(endDate.getUTCDate() + 1);

      dateFilter.$lt = endDate;
    }

    match.expectedClosingDate = dateFilter;
  }

  const filters: Record<string, unknown>[] = [
    accessFilter,
    match,
  ];

  if (status === "OPEN") {
    filters.push({
      stage: { $nin: CLOSED_DEAL_STAGES },
    });
  }

  if (status === "WON") {
    filters.push({ stage: DealStage.WON });
  }

  if (status === "LOST") {
    filters.push({ stage: DealStage.LOST });
  }

  const skip = (page - 1) * limit;

  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const [result] = await Deal.aggregate<{
    deals: DealResponse[];
    metadata: { total: number }[];
  }>([
    {
      $match: {
        $and: filters,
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
        deals: [
          { $skip: skip },
          { $limit: limit },
          ...dealDetailsPipeline(),
        ],
        metadata: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const total = result?.metadata[0]?.total ?? 0;

  return {
    deals: result?.deals ?? [],
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getDealById(
  dealId: string,
  auth: AuthUser
): Promise<DealDetailsResponse> {
  const deal = await findDeal(dealId, auth);

  let customer: DealCustomer | null = null;
  let originalLead: DealLead | null = null;

  if (
    auth.permissions.includes(
      PermissionName.CUSTOMERS_READ
    )
  ) {
    const customerFilter = await getResourceFilter(
      auth,
      ResourceType.CUSTOMERS
    );

    const customers = await Customer.aggregate<DealCustomer>([
      {
        $match: {
          ...customerFilter,
          _id: new Types.ObjectId(deal.customerId),
        },
      },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          name: 1,
          email: 1,
          company: 1,
          status: 1,
        },
      },
    ]);

    customer = customers[0] ?? null;
  }

  if (
    deal.leadId &&
    auth.permissions.includes(PermissionName.LEADS_READ)
  ) {
    const leadFilter = await getResourceFilter(
      auth,
      ResourceType.LEADS
    );

    const leads = await Lead.aggregate<DealLead>([
      {
        $match: {
          ...leadFilter,
          _id: new Types.ObjectId(deal.leadId),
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

  return {
    ...deal,
    customer,
    originalLead,
  };
}


function ensureDealIsOpen(stage: DealStage): void {
  if (CLOSED_DEAL_STAGES.includes(stage)) {
    throw new AppError(
      "Closed deals cannot be modified",
      409
    );
  }
}


export async function updateDeal(
  dealId: string,
  input: UpdateDealInput,
  auth: AuthUser
): Promise<DealResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.DEALS
  );

  const filter = {
    ...accessFilter,
    _id: new Types.ObjectId(dealId),
  };

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const deal = await Deal.findOne(filter).session(session);

      if (!deal) {
        throw new AppError("Deal not found", 404);
      }

      ensureDealIsOpen(deal.stage);

      const previousValue: Record<string, unknown> = {};
      const newValue: Record<string, unknown> = {};

      for (const [field, value] of Object.entries(input)) {
        const currentValue = deal.get(field);

        if (field === "value") {
          const decimalValue = Types.Decimal128.fromString(
            value as string
          );

          if (
            currentValue.toString() === decimalValue.toString()
          ) {
            continue;
          }

          previousValue[field] = currentValue.toString();
          newValue[field] = decimalValue.toString();

          deal.set(field, decimalValue);

          continue;
        }

        if (value instanceof Date) {
          if (
            currentValue instanceof Date &&
            currentValue.getTime() === value.getTime()
          ) {
            continue;
          }
        } else if (currentValue === value) {
          continue;
        }

        previousValue[field] = currentValue;
        newValue[field] = value;

        deal.set(field, value);
      }

      if (!Object.keys(newValue).length) {
        return;
      }

      await deal.save({ session });

      await TimelineLog.create(
        [
          {
            action: TimelineAction.DEAL_UPDATED,
            entityType: TimelineEntityType.DEAL,
            entityId: deal._id,
            performedBy: new Types.ObjectId(auth.sub),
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

  return findDeal(dealId, auth);
}


async function validateWonDeal(
  deal: {
    name: string;
    value: Types.Decimal128;
    probability: number;
    customerId: Types.ObjectId;
    assignedTo: Types.ObjectId;
    expectedClosingDate: Date;
  },
  session: mongoose.ClientSession
): Promise<void> {
  if (!deal.name.trim()) {
    throw new AppError("Deal name is required", 400);
  }

  const value = Number(deal.value.toString());

  if (!Number.isFinite(value) || value <= 0) {
    throw new AppError(
      "Deal value must be greater than zero",
      400
    );
  }

  if (
    !Number.isFinite(deal.probability) ||
    deal.probability < 0 ||
    deal.probability > 100
  ) {
    throw new AppError("Invalid deal probability", 400);
  }

  if (
    !deal.expectedClosingDate ||
    Number.isNaN(deal.expectedClosingDate.getTime())
  ) {
    throw new AppError("Invalid expected closing date", 400);
  }

  const customer = await Customer.exists({
    _id: deal.customerId,
    status: CustomerStatus.ACTIVE,
  }).session(session);

  if (!customer) {
    throw new AppError(
      "Associated customer not found or inactive",
      400
    );
  }

  const assignee = await User.exists({
    _id: deal.assignedTo,
    isActive: true,
  }).session(session);

  if (!assignee) {
    throw new AppError(
      "Assigned sales executive not found or inactive",
      400
    );
  }

  const access = await getUserAccess(
    deal.assignedTo.toString()
  );

  if (!access.roles.includes(RoleName.SALES_EXECUTIVE)) {
    throw new AppError(
      "Assigned user is not a sales executive",
      400
    );
  }
}


export async function updateDealStage(
  dealId: string,
  input: UpdateDealStageInput,
  auth: AuthUser
): Promise<DealResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.DEALS
  );

  const filter = {
    ...accessFilter,
    _id: new Types.ObjectId(dealId),
  };

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const deal = await Deal.findOne(filter).session(session);

      if (!deal) {
        throw new AppError("Deal not found", 404);
      }

      if (deal.stage === input.stage) {
        return;
      }

      ensureDealIsOpen(deal.stage);

      const allowedStages =
        DEAL_STAGE_TRANSITIONS[deal.stage];

      if (!allowedStages.includes(input.stage)) {
        throw new AppError(
          `Cannot move deal from ${deal.stage} to ${input.stage}`,
          409
        );
      }

      const previousValue = {
        stage: deal.stage,
        probability: deal.probability,
        closedAt: deal.closedAt,
        lostReason: deal.lostReason,
      };

      if (input.stage === DealStage.WON) {
        await validateWonDeal(deal, session);

        deal.probability = 100;
        deal.closedAt = new Date();
        deal.lostReason = null;
      }

      if (input.stage === DealStage.LOST) {
        const reason = input.lostReason?.trim();

        if (!reason || reason.length < 3 || reason.length > 500) {
          throw new AppError(
            "A valid lost reason is required",
            400
          );
        }

        deal.probability = 0;
        deal.closedAt = new Date();
        deal.lostReason = reason;
      }

      deal.stage = input.stage;

      await deal.save({ session });

      const newValue = {
        stage: deal.stage,
        probability: deal.probability,
        closedAt: deal.closedAt,
        lostReason: deal.lostReason,
      };

      let action = TimelineAction.DEAL_STAGE_CHANGED;

      if (deal.stage === DealStage.WON) {
        action = TimelineAction.DEAL_WON;
      }

      if (deal.stage === DealStage.LOST) {
        action = TimelineAction.DEAL_LOST;
      }

      await TimelineLog.create(
        [
          {
            action,
            entityType: TimelineEntityType.DEAL,
            entityId: deal._id,
            performedBy: new Types.ObjectId(auth.sub),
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

  return findDeal(dealId, auth);
}


export async function assignDeal(
  dealId: string,
  input: AssignDealInput,
  auth: AuthUser
): Promise<DealResponse> {
  const accessFilter = await getResourceFilter(
    auth,
    ResourceType.DEALS
  );

  const filter = {
    ...accessFilter,
    _id: new Types.ObjectId(dealId),
  };

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const deal = await Deal.findOne(filter).session(session);

      if (!deal) {
        throw new AppError("Deal not found", 404);
      }

      ensureDealIsOpen(deal.stage);

      if (deal.assignedTo.equals(input.assignedTo)) {
        return;
      }

      await validateAssignee(input.assignedTo, auth);

      const previousAssignedTo =
        deal.assignedTo.toString();

      deal.assignedTo = new Types.ObjectId(
        input.assignedTo
      );

      await deal.save({ session });

      await TimelineLog.create(
        [
          {
            action: TimelineAction.DEAL_REASSIGNED,
            entityType: TimelineEntityType.DEAL,
            entityId: deal._id,
            performedBy: new Types.ObjectId(auth.sub),

            previousValue: {
              assignedTo: previousAssignedTo,
            },

            newValue: {
              assignedTo: deal.assignedTo.toString(),
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findDeal(dealId, auth);
}