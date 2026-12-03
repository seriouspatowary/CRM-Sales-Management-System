import { Schema, model, Types } from "mongoose";
import {
  LeadSource,
  LeadStatus,
  LeadPriority,
} from "../constants/lead.constants.js";

export interface ILead {
  name: string;
  email: string;
  phone: string;
  company: string;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;
  assignedTo: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  description: string;
  convertedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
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
    company: {
      type: String,
      trim: true,
      default: "",
    },

    source: {
      type: String,
      enum: Object.values(LeadSource),
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(LeadStatus),
      default: LeadStatus.NEW,
    },

    priority: {
      type: String,
      enum: Object.values(LeadPriority),
      default: LeadPriority.MEDIUM,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    convertedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "leads",
  }
);

leadSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });

leadSchema.index({ assignedTo: 1, createdAt: -1 });

leadSchema.index({ status: 1, createdAt: -1 });

leadSchema.index({ source: 1, createdAt: -1 });

leadSchema.index({ createdAt: -1 });

export const Lead = model<ILead>("Lead", leadSchema);