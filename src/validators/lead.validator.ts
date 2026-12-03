import { z } from "zod";

import {
  LeadSource,
  LeadStatus,
  LeadPriority,
} from "../constants/lead.constants.js";

import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
  searchSchema,
} from "./common.validator.js";


const nameSchema = z.string().trim().min(2).max(100);

const emailSchema = z.string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(254);

const phoneSchema = z.string()
  .trim()
  .regex(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits");

const companySchema = z.string().trim().max(150);

const descriptionSchema = z.string().trim().max(2000);

const dateSchema = z.string()
  .date()
  .transform(value => new Date(value));


// Create lead

export const createLeadSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  company: companySchema.optional(),
  source: z.nativeEnum(LeadSource),
  priority: z.nativeEnum(LeadPriority)
    .default(LeadPriority.MEDIUM),
  assignedTo: objectIdSchema.optional(),
  description: descriptionSchema.optional(),
}).strict();


// Update lead

export const updateLeadSchema = z.object({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  company: companySchema.optional(),
  source: z.nativeEnum(LeadSource).optional(),
  priority: z.nativeEnum(LeadPriority).optional(),
  description: descriptionSchema.optional(),
}).strict().refine(
  data => Object.keys(data).length > 0,
  "At least one field must be provided"
);


// Get leads

export const getLeadsQuerySchema = z.object({
  ...paginationSchema.shape,
  ...sortSchema.shape,
  ...searchSchema.shape,

  status: z.nativeEnum(LeadStatus).optional(),
  source: z.nativeEnum(LeadSource).optional(),
  priority: z.nativeEnum(LeadPriority).optional(),
  assignedTo: objectIdSchema.optional(),

  fromDate: dateSchema.optional(),
  toDate: dateSchema.optional(),

  sortBy: z.enum([
    "name",
    "createdAt",
    "updatedAt",
  ]).default("createdAt"),

}).strict().refine(
  data => {
    if (data.fromDate && data.toDate) {
      return data.fromDate <= data.toDate;
    }

    return true;
  },
  {
    message: "fromDate cannot be greater than toDate",
    path: ["fromDate"],
  }
);


// Update lead status

export const updateLeadStatusSchema = z.object({
  status: z.nativeEnum(LeadStatus).refine(
    status => status !== LeadStatus.CONVERTED,
    "Use the lead conversion API to convert a lead"
  ),
}).strict();


// Assign or reassign lead

export const assignLeadSchema = z.object({
  assignedTo: objectIdSchema,
}).strict();


// TypeScript types

export type CreateLeadInput =
  z.infer<typeof createLeadSchema>;

export type UpdateLeadInput =
  z.infer<typeof updateLeadSchema>;

export type GetLeadsQuery =
  z.infer<typeof getLeadsQuerySchema>;

export type UpdateLeadStatusInput =
  z.infer<typeof updateLeadStatusSchema>;

export type AssignLeadInput =
  z.infer<typeof assignLeadSchema>;