import { Schema, model } from "mongoose";

export interface IRole {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "roles",
  }
);

export const Role = model<IRole>("Role", roleSchema);