import { Schema, model, Types } from "mongoose";
import {
  ActivityType,
  ActivityStatus,
  ActivityEntityType,
} from "../constants/activity.constants.js";

export interface IActivity {
  type: ActivityType;
  title: string;
  description: string;
  assignedTo: Types.ObjectId;
  relatedEntityType: ActivityEntityType;
  relatedEntityId: Types.ObjectId;
  dueDate: Date | null;
  status: ActivityStatus;
  createdBy: Types.ObjectId;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    type: {
      type: String,
      enum: Object.values(ActivityType),
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    relatedEntityType: {
      type: String,
      enum: Object.values(ActivityEntityType),
      required: true,
    },

    relatedEntityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },

   dueDate: {
      type: Date,
      default: null,
      required: function (this: IActivity) {
        return this.type !== ActivityType.NOTE;
      },
    },

   status: {
      type: String,
      enum: Object.values(ActivityStatus),
      default: ActivityStatus.PENDING,
      required: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "activities",
  }
);

activitySchema.index({
  assignedTo: 1,
  status: 1,
  dueDate: 1,
});

activitySchema.index({
  relatedEntityType: 1,
  relatedEntityId: 1,
  createdAt: -1,
});

activitySchema.index({
  status: 1,
  dueDate: 1,
});

activitySchema.index({
  assignedTo: 1,
  createdAt: -1,
});

activitySchema.index({ createdAt: -1 });

export const Activity = model<IActivity>(
  "Activity",
  activitySchema
);