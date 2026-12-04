import { z } from "zod";
import { CustomerStatus } from "../constants/customer.constants.js";
import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
  searchSchema,
} from "./common.validator.js";

const nameSchema = z.string().trim().min(2).max(100);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(254);

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{10,15}$/, "Invalid phone number");

const companySchema = z.string().trim().max(150);

const addressSchema = z.string().trim().max(500);

const dateSchema = z
  .string()
  .date()
  .transform((value) => new Date(value));

export const createCustomerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    company: companySchema.optional(),
    address: addressSchema.optional(),
    assignedTo: objectIdSchema.optional(),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    company: companySchema.optional(),
    address: addressSchema.optional(),
    status: z.nativeEnum(CustomerStatus).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const getCustomersQuerySchema = z
  .object({
    ...paginationSchema.shape,
    ...sortSchema.shape,
    ...searchSchema.shape,

    status: z.nativeEnum(CustomerStatus).optional(),
    assignedTo: objectIdSchema.optional(),
    leadId: objectIdSchema.optional(),

    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),

    sortBy: z
      .enum(["name", "createdAt", "updatedAt"])
      .default("createdAt"),
  })
  .strict()
  .refine(
    (data) =>
      !data.fromDate ||
      !data.toDate ||
      data.fromDate <= data.toDate,
    {
      message: "fromDate cannot be greater than toDate",
      path: ["fromDate"],
    }
  );

export type CreateCustomerInput = z.infer<
  typeof createCustomerSchema
>;

export type UpdateCustomerInput = z.infer<
  typeof updateCustomerSchema
>;

export type GetCustomersQuery = z.infer<
  typeof getCustomersQuerySchema
>;