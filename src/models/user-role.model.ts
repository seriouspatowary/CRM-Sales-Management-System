import { Schema, model, Types } from "mongoose";

export interface IUserRole {
  userId: Types.ObjectId;
  roleId: Types.ObjectId;
  createdAt: Date;
}

const userRoleSchema = new Schema<IUserRole>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "user_roles",
  }
);

userRoleSchema.index(
  { userId: 1, roleId: 1 },
  { unique: true }
);

userRoleSchema.index({ roleId: 1 });

export const UserRole = model<IUserRole>(
  "UserRole",
  userRoleSchema
);