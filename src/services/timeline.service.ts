import { Types } from "mongoose";
import type { PipelineStage } from "mongoose";

import { TimelineLog } from "../models/timeline-log.model.js";
import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { Deal } from "../models/deal.model.js";

import { TimelineEntityType } from "../constants/timeline.constants.js";
import { ResourceType } from "../constants/resource.constants.js";
import { PermissionName } from "../constants/permission.constants.js";

import { getResourceFilter } from "./resource-access.service.js";
import { AppError } from "../utils/app-error.js";

import type { AuthUser } from "../types/auth.types.js";

import type {
  TimelineParams,
  GetTimelineQuery,
} from "../validators/timeline.validator.js";

import type {
  TimelineResponse,
  TimelineListResult,
} from "../types/timeline.types.js";

async function validateEntityAccess(
  params: TimelineParams,
  auth: AuthUser
): Promise<void> {
  const entityId = new Types.ObjectId(params.entityId);

  let exists = false;

  switch (params.entityType) {
    case TimelineEntityType.LEAD: {
      if (!auth.permissions.includes(PermissionName.LEADS_READ)) {
        throw new AppError("Lead access denied", 403);
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.LEADS
      );

      exists = !!(await Lead.exists({
        ...filter,
        _id: entityId,
      }));

      break;
    }

    case TimelineEntityType.CUSTOMER: {
      if (!auth.permissions.includes(PermissionName.CUSTOMERS_READ)) {
        throw new AppError("Customer access denied", 403);
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.CUSTOMERS
      );

      exists = !!(await Customer.exists({
        ...filter,
        _id: entityId,
      }));

      break;
    }

    case TimelineEntityType.DEAL: {
      if (!auth.permissions.includes(PermissionName.DEALS_READ)) {
        throw new AppError("Deal access denied", 403);
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.DEALS
      );

      exists = !!(await Deal.exists({
        ...filter,
        _id: entityId,
      }));

      break;
    }

    default:
      throw new AppError("Invalid entity type", 400);
  }

  if (!exists) {
    throw new AppError("Entity not found", 404);
  }
}

export async function getTimeline(
  params: TimelineParams,
  query: GetTimelineQuery,
  auth: AuthUser
): Promise<TimelineListResult> {
  await validateEntityAccess(params, auth);

  const filter: Record<string, unknown> = {
    entityType: params.entityType,
    entityId: new Types.ObjectId(params.entityId),
  };

  if (query.action) {
    filter.action = query.action;
  }

  if (query.fromDate || query.toDate) {
    const dateFilter: Record<string, Date> = {};

    if (query.fromDate) {
      dateFilter.$gte = query.fromDate;
    }

    if (query.toDate) {
      const endDate = new Date(query.toDate);

      endDate.setUTCDate(endDate.getUTCDate() + 1);

      dateFilter.$lt = endDate;
    }

    filter.createdAt = dateFilter;
  }

  const skip = (query.page - 1) * query.limit;

  const sortOrder = query.sortOrder === "asc" ? 1 : -1;

  const pipeline: PipelineStage[] = [
    {
      $match: filter,
    },
    {
      $sort: {
        createdAt: sortOrder,
        _id: sortOrder,
      },
    },
    {
      $facet: {
        timeline: [
          { $skip: skip },
          { $limit: query.limit },

          {
            $lookup: {
              from: "users",
              localField: "performedBy",
              foreignField: "_id",
              as: "performedByUser",
            },
          },
          {
            $unwind: {
              path: "$performedByUser",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 0,
              id: { $toString: "$_id" },

              action: 1,
              entityType: 1,
              entityId: { $toString: "$entityId" },

              performedBy: {
                $toString: "$performedBy",
              },

              performedByUser: {
                $cond: [
                  {
                    $ifNull: [
                      "$performedByUser._id",
                      false,
                    ],
                  },
                  {
                    id: {
                      $toString: "$performedByUser._id",
                    },
                    name: "$performedByUser.name",
                    email: "$performedByUser.email",
                  },
                  null,
                ],
              },

              previousValue: {
                $ifNull: ["$previousValue", null],
              },

              newValue: {
                $ifNull: ["$newValue", null],
              },

              createdAt: 1,
            },
          },
        ],

        metadata: [
          { $count: "total" },
        ],
      },
    },
  ];

  const [result] = await TimelineLog.aggregate<{
    timeline: TimelineResponse[];
    metadata: { total: number }[];
  }>(pipeline);

  const total = result?.metadata[0]?.total ?? 0;

  return {
    timeline: result?.timeline ?? [],

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}