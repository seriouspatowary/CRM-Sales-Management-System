import { Schema, model, Types } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  phone: string;
  password: string;
  managerId: Types.ObjectId | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: [
        /^[0-9]{10}$/,
        "Phone number must contain exactly 10 digits",
      ],
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    managerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

userSchema.index({ managerId: 1, isActive: 1 });

userSchema.index({ createdAt: -1 });

userSchema.index({ isActive: 1, createdAt: -1 });

export const User = model<IUser>("User", userSchema);