import { Role } from "../models/role.model.js";
import { Permission } from "../models/permission.model.js";
import { RolePermission } from "../models/role-permission.model.js";

import { RoleName } from "../constants/role.constants.js";
import { PermissionName } from "../constants/permission.constants.js";

import {
  DEFAULT_ROLES,
  ROLE_PERMISSIONS,
} from "../constants/rbac.constants.js";

export async function seedRBAC(): Promise<void> {
  await Role.bulkWrite(
    DEFAULT_ROLES.map((role) => ({
      updateOne: {
        filter: { name: role.name },
        update: {
          $setOnInsert: role,
        },
        upsert: true,
      },
    }))
  );

  console.log("Default roles seeded");

  await Permission.bulkWrite(
    Object.values(PermissionName).map((name) => ({
      updateOne: {
        filter: { name },
        update: {
          $setOnInsert: {
            name,
            description: name.replace(/[:_]/g, " "),
          },
        },
        upsert: true,
      },
    }))
  );

  console.log("Default permissions seeded");

  const roles = await Role.find({
    name: { $in: Object.values(RoleName) },
  }).lean();

  const permissions = await Permission.find({
    name: { $in: Object.values(PermissionName) },
  }).lean();

  const permissionMap = new Map(
    permissions.map((permission) => [
      permission.name,
      permission._id,
    ])
  );

  const operations = roles.flatMap((role) => {
    const permissionNames =
      ROLE_PERMISSIONS[role.name as RoleName];

    return permissionNames.map((name) => {
      const permissionId = permissionMap.get(name);

      if (!permissionId) {
        throw new Error(`Permission not found: ${name}`);
      }

      return {
        updateOne: {
          filter: {
            roleId: role._id,
            permissionId,
          },
          update: {
            $setOnInsert: {
              roleId: role._id,
              permissionId,
            },
          },
          upsert: true,
        },
      };
    });
  });

  if (operations.length > 0) {
    await RolePermission.bulkWrite(operations);
  }

  console.log("Role-permission mappings seeded");
}