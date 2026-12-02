import { Schema, model, Types } from "mongoose";
import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

export interface ITimelineLog {
  action: TimelineAction;
  entityType: TimelineEntityType;
  entityId: Types.ObjectId;
  performedBy: Types.ObjectId;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: Date;
}

const timelineLogSchema = new Schema<ITimelineLog>(
  {
    action: {
      type: String,
      enum: Object.values(TimelineAction),
      required: true,
    },

    entityType: {
      type: String,
      enum: Object.values(TimelineEntityType),
      required: true,
    },

    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },

    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    previousValue: {
      type: Schema.Types.Mixed,
      default: null,
    },

    newValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "timeline_logs",
  }
);

timelineLogSchema.index({
  entityType: 1,
  entityId: 1,
  createdAt: -1,
});

timelineLogSchema.index({
  performedBy: 1,
  createdAt: -1,
});

timelineLogSchema.index({
  action: 1,
  createdAt: -1,
});

timelineLogSchema.index({ createdAt: -1 });

export const TimelineLog = model<ITimelineLog>(
  "TimelineLog",
  timelineLogSchema
);