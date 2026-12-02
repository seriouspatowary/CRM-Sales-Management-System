import { Schema, model } from "mongoose";

export interface IPermission {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const permissionSchema = new Schema<IPermission>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "permissions",
  }
);

export const Permission = model<IPermission>(
  "Permission",
  permissionSchema
);