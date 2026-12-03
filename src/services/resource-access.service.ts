import { Types } from "mongoose";

import { User } from "../models/user.model.js";
import { AppError } from "../utils/app-error.js";

import {
  ResourceType,
  AccessScope,
} from "../constants/resource.constants.js";

import type { AuthUser } from "../types/auth.types.js";


export function getAccessScope(
  auth: AuthUser,
  resource: ResourceType
): AccessScope {

  const permissions = new Set(auth.permissions);

  if (permissions.has(`${resource}:scope:all`)) {
    return AccessScope.ALL;
  }

  if (permissions.has(`${resource}:scope:team`)) {
    return AccessScope.TEAM;
  }

  if (permissions.has(`${resource}:scope:own`)) {
    return AccessScope.OWN;
  }

  throw new AppError("Resource access denied", 403);
}


export async function getSubordinateIds(
  userId: string
): Promise<Types.ObjectId[]> {

  const result = await User.aggregate<{
    subordinateIds: Types.ObjectId[];
  }>([
    {
      $match: {
        _id: new Types.ObjectId(userId),
      },
    },
    {
      $graphLookup: {
        from: "users",
        startWith: "$_id",
        connectFromField: "_id",
        connectToField: "managerId",
        as: "subordinates",
      },
    },
    {
      $project: {
        _id: 0,
        subordinateIds: "$subordinates._id",
      },
    },
  ]);

  return result[0]?.subordinateIds ?? [];
}


export async function getResourceFilter(
  auth: AuthUser,
  resource: ResourceType
): Promise<Record<string, unknown>> {

  const scope = getAccessScope(auth, resource);

  if (scope === AccessScope.ALL) {
    return {};
  }

  const userId = new Types.ObjectId(auth.sub);

  if (scope === AccessScope.OWN) {
    return {
      assignedTo: userId,
    };
  }

  const subordinateIds = await getSubordinateIds(auth.sub);

  return {
    assignedTo: {
      $in: [userId, ...subordinateIds],
    },
  };
}