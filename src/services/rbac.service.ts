import { Types } from "mongoose";

import { UserRole } from "../models/user-role.model.js";
import { AppError } from "../utils/app-error.js";

export interface UserAccess {
  roles: string[];
  permissions: string[];
}

export async function getUserAccess(
  userId: string
): Promise<UserAccess> {

  if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const result = await UserRole.aggregate<UserAccess>([
    {
      $match: {
        userId: new Types.ObjectId(userId),
      },
    },
    {
      $lookup: {
        from: "roles",
        localField: "roleId",
        foreignField: "_id",
        as: "role",
      },
    },
    {
      $unwind: "$role",
    },
    {
      $lookup: {
        from: "role_permissions",
        localField: "role._id",
        foreignField: "roleId",
        as: "rolePermissions",
      },
    },
    {
      $lookup: {
        from: "permissions",
        localField: "rolePermissions.permissionId",
        foreignField: "_id",
        as: "permissions",
      },
    },
    {
      $unwind: {
        path: "$permissions",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $group: {
        _id: "$userId",
        roles: {
          $addToSet: "$role.name",
        },
        permissions: {
          $addToSet: "$permissions.name",
        },
      },
    },
    {
      $project: {
        _id: 0,
        roles: 1,
        permissions: 1,
      },
    },
  ]);

  return result[0] ?? {
    roles: [],
    permissions: [],
  };
}