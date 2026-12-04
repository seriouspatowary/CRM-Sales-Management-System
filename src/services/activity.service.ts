import mongoose, { Types } from "mongoose";
import type { PipelineStage, ClientSession } from "mongoose";

import { Activity } from "../models/activity.model.js";
import { User } from "../models/user.model.js";
import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { Deal } from "../models/deal.model.js";
import { TimelineLog } from "../models/timeline-log.model.js";

import {
  ActivityType,
  ActivityStatus,
  ActivityEntityType,
  ActivityDisplayStatus,
} from "../constants/activity.constants.js";

import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

import {
  ResourceType,
  AccessScope,
} from "../constants/resource.constants.js";

import { PermissionName } from "../constants/permission.constants.js";

import {
  getAccessScope,
  getResourceFilter,
  getSubordinateIds,
} from "./resource-access.service.js";

import { AppError } from "../utils/app-error.js";

import type { AuthUser } from "../types/auth.types.js";

import type {
  CreateActivityInput,
  UpdateActivityInput,
  GetActivitiesQuery,
} from "../validators/activity.validator.js";

import type {
  ActivityResponse,
  ActivityDetailsResponse,
  ActivityRelatedEntity,
  ActivityListResult,
} from "../types/activity.types.js";

const timelineEntityMap: Record<
  ActivityEntityType,
  TimelineEntityType
> = {
  [ActivityEntityType.LEAD]: TimelineEntityType.LEAD,
  [ActivityEntityType.CUSTOMER]: TimelineEntityType.CUSTOMER,
  [ActivityEntityType.DEAL]: TimelineEntityType.DEAL,
  [ActivityEntityType.USER]: TimelineEntityType.USER,
};




function activityDetailsPipeline(
  now: Date = new Date()
): PipelineStage.FacetPipelineStage[] {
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

        type: 1,
        title: 1,
        description: 1,

        assignedTo: {
          $toString: "$assignedTo",
        },

        assignedUser: {
          id: { $toString: "$assignedUser._id" },
          name: "$assignedUser.name",
          email: "$assignedUser.email",
        },

        relatedEntityType: 1,

        relatedEntityId: {
          $toString: "$relatedEntityId",
        },

        dueDate: 1,

        status: {
          $switch: {
            branches: [
              {
                case: {
                  $eq: [
                    "$status",
                    ActivityStatus.COMPLETED,
                  ],
                },
                then: ActivityDisplayStatus.COMPLETED,
              },
              {
                case: {
                  $and: [
                    {
                      $ne: ["$dueDate", null],
                    },
                    {
                      $lt: ["$dueDate", now],
                    },
                  ],
                },
                then: ActivityDisplayStatus.OVERDUE,
              },
            ],
            default: ActivityDisplayStatus.PENDING,
          },
        },

        createdBy: {
          $toString: "$createdBy",
        },

        createdByUser: {
          id: { $toString: "$createdByUser._id" },
          name: "$createdByUser.name",
          email: "$createdByUser.email",
        },

        completedAt: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];
}

async function validateAssignee(
  assignedTo: string,
  auth: AuthUser,
  session?: ClientSession
): Promise<void> {
  const scope = getAccessScope(
    auth,
    ResourceType.ACTIVITIES
  );

  if (
    scope === AccessScope.OWN &&
    assignedTo !== auth.sub
  ) {
    throw new AppError(
      "You cannot assign activities to another user",
      403
    );
  }

  if (
    scope === AccessScope.TEAM &&
    assignedTo !== auth.sub
  ) {
    const subordinateIds = await getSubordinateIds(
      auth.sub
    );

    const isTeamMember = subordinateIds.some(
      (id) => id.toString() === assignedTo
    );

    if (!isTeamMember) {
      throw new AppError(
        "User does not belong to your team",
        403
      );
    }
  }

  const query = User.exists({
    _id: new Types.ObjectId(assignedTo),
    isActive: true,
  });

  if (session) {
    query.session(session);
  }

  const user = await query;

  if (!user) {
    throw new AppError(
      "Assigned user is invalid or inactive",
      400
    );
  }
}

async function getRelatedEntity(
  entityType: ActivityEntityType,
  entityId: string,
  auth: AuthUser,
  session?: ClientSession
): Promise<ActivityRelatedEntity | null> {
  const id = new Types.ObjectId(entityId);

  switch (entityType) {
    case ActivityEntityType.LEAD: {
      if (
        !auth.permissions.includes(
          PermissionName.LEADS_READ
        )
      ) {
        return null;
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.LEADS
      );

      const query = Lead.findOne({
        ...filter,
        _id: id,
      })
        .select("_id name")
        .lean();

      if (session) query.session(session);

      const lead = await query;

      if (!lead) return null;

      return {
        id: lead._id.toString(),
        name: lead.name,
        type: ActivityEntityType.LEAD,
      };
    }

    case ActivityEntityType.CUSTOMER: {
      if (
        !auth.permissions.includes(
          PermissionName.CUSTOMERS_READ
        )
      ) {
        return null;
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.CUSTOMERS
      );

      const query = Customer.findOne({
        ...filter,
        _id: id,
      })
        .select("_id name")
        .lean();

      if (session) query.session(session);

      const customer = await query;

      if (!customer) return null;

      return {
        id: customer._id.toString(),
        name: customer.name,
        type: ActivityEntityType.CUSTOMER,
      };
    }

    case ActivityEntityType.DEAL: {
      if (
        !auth.permissions.includes(
          PermissionName.DEALS_READ
        )
      ) {
        return null;
      }

      const filter = await getResourceFilter(
        auth,
        ResourceType.DEALS
      );

      const query = Deal.findOne({
        ...filter,
        _id: id,
      })
        .select("_id name")
        .lean();

      if (session) query.session(session);

      const deal = await query;

      if (!deal) return null;

      return {
        id: deal._id.toString(),
        name: deal.name,
        type: ActivityEntityType.DEAL,
      };
    }

    case ActivityEntityType.USER: {
      const scope = getAccessScope(
        auth,
        ResourceType.ACTIVITIES
      );

      if (
        scope === AccessScope.OWN &&
        entityId !== auth.sub
      ) {
        return null;
      }

      if (
        scope === AccessScope.TEAM &&
        entityId !== auth.sub
      ) {
        const subordinateIds =
          await getSubordinateIds(auth.sub);

        const isTeamMember = subordinateIds.some(
          (userId) => userId.toString() === entityId
        );

        if (!isTeamMember) return null;
      }

      const query = User.findById(id)
        .select("_id name")
        .lean();

      if (session) query.session(session);

      const user = await query;

      if (!user) return null;

      return {
        id: user._id.toString(),
        name: user.name,
        type: ActivityEntityType.USER,
      };
    }

    default:
      return null;
  }
}

async function validateRelatedEntity(
  entityType: ActivityEntityType,
  entityId: string,
  auth: AuthUser,
  session?: ClientSession
): Promise<void> {
  const entity = await getRelatedEntity(
    entityType,
    entityId,
    auth,
    session
  );

  if (!entity) {
    throw new AppError(
      "Related entity not found or inaccessible",
      404
    );
  }
}

async function findActivity(
  activityId: string,
  auth: AuthUser
): Promise<ActivityResponse> {
  const filter = await getResourceFilter(
    auth,
    ResourceType.ACTIVITIES
  );

  const [activity] =
    await Activity.aggregate<ActivityResponse>([
      {
        $match: {
          ...filter,
          _id: new Types.ObjectId(activityId),
        },
      },
      ...activityDetailsPipeline(),
    ]);

  if (!activity) {
    throw new AppError(
      "Activity not found",
      404
    );
  }

  return activity;
}


export async function createActivity(
  input: CreateActivityInput,
  auth: AuthUser
): Promise<ActivityResponse> {
  const scope = getAccessScope(
    auth,
    ResourceType.ACTIVITIES
  );

  let assignedTo = input.assignedTo;

  if (scope === AccessScope.OWN) {
    if (assignedTo && assignedTo !== auth.sub) {
      throw new AppError(
        "You cannot assign activities to another user",
        403
      );
    }

    assignedTo = auth.sub;
  }

  if (!assignedTo) {
    throw new AppError("Assigned user is required", 400);
  }

  const assigneeId = assignedTo;
  const session = await mongoose.startSession();

  const activityId = new Types.ObjectId();

  try {
    await session.withTransaction(async () => {
      await validateAssignee(
        assigneeId,
        auth,
        session
      );

      await validateRelatedEntity(
        input.relatedEntityType,
        input.relatedEntityId,
        auth,
        session
      );

      const now = new Date();
      const isNote = input.type === ActivityType.NOTE;

      if (!isNote && !input.dueDate) {
        throw new AppError(
          "Due date is required for scheduled activities",
          400
        );
      }

      if (
        !isNote &&
        input.dueDate &&
        input.dueDate < now
      ) {
        throw new AppError(
          "Due date cannot be in the past",
          400
        );
      }

      const [activity] = await Activity.create(
        [
          {
            _id: activityId,
            type: input.type,
            title: input.title,
            description: input.description ?? "",

            assignedTo: new Types.ObjectId(assigneeId),

            relatedEntityType: input.relatedEntityType,

            relatedEntityId: new Types.ObjectId(
              input.relatedEntityId
            ),

            dueDate: isNote
              ? null
              : input.dueDate,

            status: isNote
              ? ActivityStatus.COMPLETED
              : ActivityStatus.PENDING,

            createdBy: new Types.ObjectId(auth.sub),

            completedAt: isNote ? now : null,
          },
        ],
        { session }
      );

      let action: TimelineAction =
        TimelineAction.ACTIVITY_CREATED;

      if (activity.type === ActivityType.NOTE) {
        action = TimelineAction.NOTE_ADDED;
      }

      if (activity.type === ActivityType.FOLLOW_UP) {
        action = TimelineAction.FOLLOW_UP_CREATED;
      }

      await TimelineLog.create(
        [
          {
            action,

            entityType:
              timelineEntityMap[activity.relatedEntityType],

            entityId: activity.relatedEntityId,

            performedBy: new Types.ObjectId(auth.sub),

            previousValue: null,

            newValue: {
              activityId: activity._id.toString(),
              type: activity.type,
              title: activity.title,
              description: activity.description,
              assignedTo: activity.assignedTo.toString(),
              dueDate: activity.dueDate,
              status: activity.status,
              completedAt: activity.completedAt,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findActivity(
    activityId.toString(),
    auth
  );
}

export async function getActivities(
  query: GetActivitiesQuery,
  auth: AuthUser
): Promise<ActivityListResult> {
  const resourceFilter = await getResourceFilter(
    auth,
    ResourceType.ACTIVITIES
  );

  const now = new Date();

  const filters: Record<string, unknown>[] = [
    resourceFilter,
  ];

  if (query.type) {
    filters.push({
      type: query.type,
    });
  }

  if (query.assignedTo) {
    filters.push({
      assignedTo: new Types.ObjectId(
        query.assignedTo
      ),
    });
  }

  if (query.relatedEntityType) {
    filters.push({
      relatedEntityType: query.relatedEntityType,
    });
  }

  if (query.relatedEntityId) {
    filters.push({
      relatedEntityId: new Types.ObjectId(
        query.relatedEntityId
      ),
    });
  }

  // Search

  if (query.search) {
    const escapedSearch = query.search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(
      escapedSearch,
      "i"
    );

    filters.push({
      $or: [
        { title: searchRegex },
        { description: searchRegex },
      ],
    });
  }

  // Activity status

  if (
    query.status === ActivityDisplayStatus.COMPLETED
  ) {
    filters.push({
      status: ActivityStatus.COMPLETED,
    });
  }

  if (
    query.status === ActivityDisplayStatus.OVERDUE
  ) {
    filters.push({
      status: ActivityStatus.PENDING,

      dueDate: {
        $ne: null,
        $lt: now,
      },
    });
  }

  if (
    query.status === ActivityDisplayStatus.PENDING
  ) {
    filters.push({
      status: ActivityStatus.PENDING,

      $or: [
        { dueDate: null },
        {
          dueDate: {
            $gte: now,
          },
        },
      ],
    });
  }

  // Created date filtering

  if (query.fromDate || query.toDate) {
    const createdAt: Record<string, Date> = {};

    if (query.fromDate) {
      createdAt.$gte = query.fromDate;
    }

    if (query.toDate) {
      const endDate = new Date(query.toDate);

      endDate.setUTCDate(
        endDate.getUTCDate() + 1
      );

      createdAt.$lt = endDate;
    }

    filters.push({ createdAt });
  }

  // Due date filtering

  if (query.dueFromDate || query.dueToDate) {
    const dueDate: Record<string, Date> = {};

    if (query.dueFromDate) {
      dueDate.$gte = query.dueFromDate;
    }

    if (query.dueToDate) {
      const endDate = new Date(query.dueToDate);

      endDate.setUTCDate(
        endDate.getUTCDate() + 1
      );

      dueDate.$lt = endDate;
    }

    filters.push({ dueDate });
  }

  const match = {
    $and: filters,
  };

  const skip = (query.page - 1) * query.limit;

  const sortDirection: 1 | -1 =
    query.sortOrder === "asc" ? 1 : -1;

  const sort: Record<string, 1 | -1> = {
    [query.sortBy]: sortDirection,
    _id: sortDirection,
  };

  const [result] = await Activity.aggregate<{
    activities: ActivityResponse[];
    metadata: { total: number }[];
  }>([
    {
      $match: match,
    },
    {
      $sort: sort,
    },
    {
      $facet: {
        activities: [
          { $skip: skip },
          { $limit: query.limit },

          ...activityDetailsPipeline(now),
        ],

        metadata: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const activities = result?.activities ?? [];

  const total =
    result?.metadata[0]?.total ?? 0;

  return {
    activities,

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(
        total / query.limit
      ),
    },
  };
}


export async function getActivityById(
  activityId: string,
  auth: AuthUser
): Promise<ActivityDetailsResponse> {
  const activity = await findActivity(
    activityId,
    auth
  );

  const relatedEntity = await getRelatedEntity(
    activity.relatedEntityType,
    activity.relatedEntityId,
    auth
  );

  return {
    ...activity,
    relatedEntity,
  };
}

function ensureActivityIsPending(
  status: ActivityStatus
): void {
  if (status === ActivityStatus.COMPLETED) {
    throw new AppError(
      "Completed activities cannot be modified",
      409
    );
  }
}

export async function updateActivity(
  activityId: string,
  input: UpdateActivityInput,
  auth: AuthUser
): Promise<ActivityResponse> {
  const filter = await getResourceFilter(
    auth,
    ResourceType.ACTIVITIES
  );

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const activity = await Activity.findOne({
        ...filter,
        _id: new Types.ObjectId(activityId),
      }).session(session);

      if (!activity) {
        throw new AppError("Activity not found", 404);
      }

      ensureActivityIsPending(activity.status);

      const previousValue: Record<string, unknown> = {};
      const newValue: Record<string, unknown> = {};

      if (
        input.title !== undefined &&
        input.title !== activity.title
      ) {
        previousValue.title = activity.title;
        activity.title = input.title;
        newValue.title = activity.title;
      }

      if (
        input.description !== undefined &&
        input.description !== activity.description
      ) {
        previousValue.description = activity.description;
        activity.description = input.description;
        newValue.description = activity.description;
      }

      if (input.dueDate !== undefined) {
        if (activity.type === ActivityType.NOTE) {
          throw new AppError(
            "Notes cannot have a due date",
            400
          );
        }

        if (input.dueDate.getTime() < Date.now()) {
          throw new AppError(
            "Due date cannot be in the past",
            400
          );
        }

        if (
          input.dueDate.getTime() !==
          activity.dueDate?.getTime()
        ) {
          previousValue.dueDate = activity.dueDate;
          activity.dueDate = input.dueDate;
          newValue.dueDate = activity.dueDate;
        }
      }

      if (Object.keys(newValue).length === 0) {
        return;
      }

      await activity.save({ session });

      await TimelineLog.create(
        [
          {
            action: TimelineAction.ACTIVITY_UPDATED,

            entityType:
              timelineEntityMap[activity.relatedEntityType],

            entityId: activity.relatedEntityId,

            performedBy: new Types.ObjectId(auth.sub),

            previousValue: {
              activityId: activity._id.toString(),
              ...previousValue,
            },

            newValue: {
              activityId: activity._id.toString(),
              ...newValue,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findActivity(activityId, auth);
}


export async function completeActivity(
  activityId: string,
  auth: AuthUser
): Promise<ActivityResponse> {
  const filter = await getResourceFilter(
    auth,
    ResourceType.ACTIVITIES
  );

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const activity = await Activity.findOne({
        ...filter,
        _id: new Types.ObjectId(activityId),
      }).session(session);

      if (!activity) {
        throw new AppError("Activity not found", 404);
      }

      if (activity.status === ActivityStatus.COMPLETED) {
        return;
      }

      const previousValue = {
        activityId: activity._id.toString(),
        status: activity.status,
        completedAt: activity.completedAt,
      };

      activity.status = ActivityStatus.COMPLETED;
      activity.completedAt = new Date();

      await activity.save({ session });

      const action =
        activity.type === ActivityType.FOLLOW_UP
          ? TimelineAction.FOLLOW_UP_COMPLETED
          : TimelineAction.ACTIVITY_COMPLETED;

      await TimelineLog.create(
        [
          {
            action,

            entityType:
              timelineEntityMap[activity.relatedEntityType],

            entityId: activity.relatedEntityId,

            performedBy: new Types.ObjectId(auth.sub),

            previousValue,

            newValue: {
              activityId: activity._id.toString(),
              status: activity.status,
              completedAt: activity.completedAt,
            },
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return findActivity(activityId, auth);
}

export async function deleteActivity(
  activityId: string,
  auth: AuthUser
): Promise<void> {
  const filter = await getResourceFilter(
    auth,
    ResourceType.ACTIVITIES
  );

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const activity = await Activity.findOne({
        ...filter,
        _id: new Types.ObjectId(activityId),
      }).session(session);

      if (!activity) {
        throw new AppError("Activity not found", 404);
      }

      await TimelineLog.create(
        [
          {
            action: TimelineAction.ACTIVITY_DELETED,

            entityType:
              timelineEntityMap[activity.relatedEntityType],

            entityId: activity.relatedEntityId,

            performedBy: new Types.ObjectId(auth.sub),

            previousValue: {
              activityId: activity._id.toString(),
              type: activity.type,
              title: activity.title,
              description: activity.description,
              assignedTo: activity.assignedTo.toString(),
              status: activity.status,
              dueDate: activity.dueDate,
              completedAt: activity.completedAt,
            },

            newValue: null,
          },
        ],
        { session }
      );

      await activity.deleteOne({ session });
    });
  } finally {
    await session.endSession();
  }
}