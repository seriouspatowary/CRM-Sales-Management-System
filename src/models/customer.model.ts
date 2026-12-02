import { Schema, model, Types } from "mongoose";
import { CustomerStatus } from "../constants/customer.constants.js";

export interface ICustomer {
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  leadId: Types.ObjectId | null;
  assignedTo: Types.ObjectId;
  createdBy: Types.ObjectId;
  status: CustomerStatus;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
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
    },

    company: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    leadId: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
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

    status: {
      type: String,
      enum: Object.values(CustomerStatus),
      default: CustomerStatus.ACTIVE,
    },
  },
  {
    timestamps: true,
    collection: "customers",
  }
);

customerSchema.index(
  { leadId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      leadId: { $type: "objectId" },
    },
  }
);

customerSchema.index({ email: 1 });

customerSchema.index({ assignedTo: 1, createdAt: -1 });

customerSchema.index({ status: 1, createdAt: -1 });

customerSchema.index({ createdAt: -1 });

export const Customer = model<ICustomer>(
  "Customer",
  customerSchema
);