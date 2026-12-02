import { Schema, model, Types } from "mongoose";
import { DealStage } from "../constants/deal.constants.js";

export interface IDeal {
  name: string;
  leadId: Types.ObjectId | null;
  customerId: Types.ObjectId;
  assignedTo: Types.ObjectId;
  createdBy: Types.ObjectId;
  value: Types.Decimal128;
  probability: number;
  expectedClosingDate: Date;
  stage: DealStage;
  description: string;
  lostReason: string | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const dealSchema = new Schema<IDeal>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    leadId: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    value: {
      type: Schema.Types.Decimal128,
      required: true,
      validate: {
        validator: (value: Types.Decimal128) => {
          const amount = Number(value.toString());
          return Number.isFinite(amount) && amount > 0;
        },
        message: "Deal value must be greater than zero",
      },
    },

    probability: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 10,
    },

    expectedClosingDate: {
      type: Date,
      required: true,
    },

    stage: {
      type: String,
      enum: Object.values(DealStage),
      default: DealStage.QUALIFICATION,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    lostReason: {
      type: String,
      trim: true,
      default: null,
    },

    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "deals",
  }
);

dealSchema.index({ customerId: 1 });

dealSchema.index({ leadId: 1 });

dealSchema.index({ assignedTo: 1, stage: 1 });

dealSchema.index({ assignedTo: 1, createdAt: -1 });

dealSchema.index({ stage: 1, expectedClosingDate: 1 });

dealSchema.index({ stage: 1, closedAt: -1 });

dealSchema.index({ createdAt: -1 });

export const Deal = model<IDeal>("Deal", dealSchema);