import { Schema, model, Types } from "mongoose";

export interface IRolePermission {
  roleId: Types.ObjectId;
  permissionId: Types.ObjectId;
  createdAt: Date;
}

const rolePermissionSchema = new Schema<IRolePermission>(
  {
    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },

    permissionId: {
      type: Schema.Types.ObjectId,
      ref: "Permission",
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "role_permissions",
  }
);

rolePermissionSchema.index(
  { roleId: 1, permissionId: 1 },
  { unique: true }
);

rolePermissionSchema.index({ permissionId: 1 });

export const RolePermission = model<IRolePermission>(
  "RolePermission",
  rolePermissionSchema
);