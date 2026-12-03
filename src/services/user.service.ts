import bcrypt from "bcrypt";
import mongoose, { Types } from "mongoose";
import type { PipelineStage } from "mongoose";

import { User } from "../models/user.model.js";
import { Role } from "../models/role.model.js";
import { UserRole } from "../models/user-role.model.js";
import { AppError } from "../utils/app-error.js";
import { UserListResult, UserResponse } from "../types/user.types.js";
import { CreateUserInput, GetUsersQuery, UpdateUserInput, UpdateUserStatusInput } from "../validators/user.validator.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { TimelineLog } from "../models/timeline-log.model.js";
import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { Deal } from "../models/deal.model.js";
import { Activity } from "../models/activity.model.js";
import { ActivityEntityType } from "../constants/activity.constants.js";
import { TimelineEntityType } from "../constants/timeline.constants.js";


function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


function userDetailsPipeline(): PipelineStage.FacetPipelineStage[] {
  return [
    {
      $lookup: {
        from: "user_roles",
        localField: "_id",
        foreignField: "userId",
        as: "userRoles",
      },
    },
    {
      $lookup: {
        from: "roles",
        localField: "userRoles.roleId",
        foreignField: "_id",
        as: "roleDetails",
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "managerId",
        foreignField: "_id",
        as: "managerDetails",
      },
    },
    {
      $unwind: {
        path: "$managerDetails",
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
        roles: "$roleDetails.name",
        managerId: { $toString: "$managerId" },

        manager: {
          $cond: [
            {
              $ifNull: ["$managerDetails._id", false],
            },
            {
              id: {
                $toString: "$managerDetails._id",
              },
              name: "$managerDetails.name",
              email: "$managerDetails.email",
            },
            null,
          ],
        },

        isActive: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];
}

export async function getUserById(
  userId: string
): Promise<UserResponse> {

  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const users = await User.aggregate<UserResponse>([
    {
      $match: {
        _id: new Types.ObjectId(userId),
      },
    },
    ...userDetailsPipeline(),
  ]);

  const user = users[0];

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
}


async function validateManager(
  managerId: string
): Promise<void> {

  const manager = await User.exists({
    _id: managerId,
    isActive: true,
  });

  if (!manager) {
    throw new AppError(
      "Manager not found or inactive",
      400
    );
  }
}

export async function createUser(
  input: CreateUserInput
): Promise<UserResponse> {

  const {
    name,
    email,
    phone,
    password,
    role,
    managerId,
    isActive,
  } = input;

  const existingUser = await User.exists({ email });

  if (existingUser) {
    throw new AppError(
      "User with this email already exists",
      409
    );
  }

  const assignedRole = await Role.findOne({
    name: role,
  })
    .select("_id")
    .lean();

  if (!assignedRole) {
    throw new AppError("Role not found", 400);
  }

  if (managerId) {
    await validateManager(managerId);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const userId = new Types.ObjectId();

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {

      await User.create(
        [
          {
            _id: userId,
            name,
            email,
            phone,
            password: hashedPassword,
            managerId: managerId ?? null,
            isActive,
          },
        ],
        { session }
      );

      await UserRole.create(
        [
          {
            userId,
            roleId: assignedRole._id,
          },
        ],
        { session }
      );

    });
  } finally {
    await session.endSession();
  }

  return getUserById(userId.toString());
}


export async function getUsers(
  query: GetUsersQuery
): Promise<UserListResult> {

  const {
    page,
    limit,
    search,
    role,
    isActive,
    managerId,
    sortBy,
    sortOrder,
  } = query;

  const skip = (page - 1) * limit;

  const match: Record<string, unknown> = {};

  if (isActive !== undefined) {
    match.isActive = isActive;
  }

  if (managerId) {
    match.managerId = new Types.ObjectId(managerId);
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
    ];
  }

  if (role) {
    const selectedRole = await Role.findOne({
      name: role,
    })
      .select("_id")
      .lean();

    if (!selectedRole) {
      throw new AppError("Role not found", 400);
    }

    const userIds = await UserRole.distinct("userId", {
      roleId: selectedRole._id,
    });

    match._id = { $in: userIds };
  }

  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const result = await User.aggregate<{
    users: UserResponse[];
    metadata: { total: number }[];
  }>([
    {
      $match: match,
    },
    {
      $sort: {
        [sortBy]: sortDirection,
        _id: sortDirection,
      },
    },
    {
      $facet: {
        users: [
          { $skip: skip },
          { $limit: limit },
          ...userDetailsPipeline(),
        ],
        metadata: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const users = result[0]?.users ?? [];
  const total = result[0]?.metadata[0]?.total ?? 0;

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function validateManagerHierarchy(
  userId: string,
  managerId: string
): Promise<void> {

  if (userId.toLowerCase() === managerId.toLowerCase()) {
    throw new AppError(
      "A user cannot be their own manager",
      400
    );
  }

  await validateManager(managerId);

  const result = await User.aggregate([
    {
      $match: {
        _id: new Types.ObjectId(managerId),
      },
    },
    {
      $graphLookup: {
        from: "users",
        startWith: "$managerId",
        connectFromField: "managerId",
        connectToField: "_id",
        as: "ancestors",
      },
    },
    {
      $match: {
        "ancestors._id": new Types.ObjectId(userId),
      },
    },
    {
      $project: {
        _id: 1,
      },
    },
  ]);

  if (result.length > 0) {
    throw new AppError(
      "Manager assignment creates a circular hierarchy",
      400
    );
  }
}

export async function updateUser(
  userId: string,
  input: UpdateUserInput
): Promise<UserResponse> {

  const user = await User.findById(userId)
    .select("_id email managerId")
    .lean();

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (input.email !== undefined) {
    const existingUser = await User.exists({
      email: input.email,
      _id: { $ne: user._id },
    });

    if (existingUser) {
      throw new AppError(
        "User with this email already exists",
        409
      );
    }
  }

  if (input.managerId) {
    await validateManagerHierarchy(
      userId,
      input.managerId
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    {
      $set: input,
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("_id");

  if (!updatedUser) {
    throw new AppError("User not found", 404);
  }

  return getUserById(userId);
}


export async function updateUserStatus(
  userId: string,
  input: UpdateUserStatusInput
): Promise<UserResponse> {

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        isActive: input.isActive,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("_id");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!input.isActive) {
    await RefreshToken.updateMany(
      {
        userId: user._id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );
  }

  return getUserById(userId);
}


export async function deleteUser(
  userId: string
): Promise<void> {

  const user = await User.exists({ _id: userId });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const [
    subordinates,
    leads,
    customers,
    deals,
    activities,
    timelineLogs,
  ] = await Promise.all([
    User.exists({ managerId: userId }),

    Lead.exists({
      $or: [
        { assignedTo: userId },
        { createdBy: userId },
      ],
    }),

    Customer.exists({
      $or: [
        { assignedTo: userId },
        { createdBy: userId },
      ],
    }),

    Deal.exists({
      $or: [
        { assignedTo: userId },
        { createdBy: userId },
      ],
    }),

    Activity.exists({
      $or: [
        { assignedTo: userId },
        { createdBy: userId },
        {
          relatedEntityType: ActivityEntityType.USER,
          relatedEntityId: userId,
        },
      ],
     }),

    TimelineLog.exists({
      $or: [
        { performedBy: userId },
        {
          entityType: TimelineEntityType.USER,
          entityId: userId,
        },
      ],
  }),
  ]);

  if (
    subordinates ||
    leads ||
    customers ||
    deals ||
    activities ||
    timelineLogs
  ) {
    throw new AppError(
      "User has associated records. Deactivate the account instead.",
      409
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {

      await RefreshToken.deleteMany(
        { userId },
        { session }
      );

      await UserRole.deleteMany(
        { userId },
        { session }
      );

      await User.deleteOne(
        { _id: userId },
        { session }
      );

    });
  } finally {
    await session.endSession();
  }
}