import { z } from "zod";

import { RoleName } from "../constants/role.constants.js";

import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
  searchSchema,
} from "./common.validator.js";

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must contain at least 2 characters")
  .max(100);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(254);

const phoneSchema = z.string()
  .trim()
  .regex(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits");

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  );

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  role: z.nativeEnum(RoleName),
  managerId: objectIdSchema.nullable().optional(),
  isActive: z.boolean().default(true),
}).strict();

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  managerId: objectIdSchema.nullable().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
}).strict();

export const updateUserRolesSchema = z.object({
  roles: z.array(z.nativeEnum(RoleName))
    .min(1, "At least one role is required")
    .refine(
      (roles) => new Set(roles).size === roles.length,
      "Duplicate roles are not allowed"
    ),
}).strict();

export const getUsersQuerySchema = z.object({
  ...paginationSchema.shape,
  ...sortSchema.shape,
  ...searchSchema.shape,

  role: z.nativeEnum(RoleName).optional(),

  isActive: z.enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  managerId: objectIdSchema.optional(),

  sortBy: z.enum([
    "name",
    "email",
    "createdAt",
    "updatedAt",
  ]).default("createdAt"),
}).strict();

export type CreateUserInput =
  z.infer<typeof createUserSchema>;

export type UpdateUserInput =
  z.infer<typeof updateUserSchema>;

export type UpdateUserStatusInput =
  z.infer<typeof updateUserStatusSchema>;

export type UpdateUserRolesInput =
  z.infer<typeof updateUserRolesSchema>;

export type GetUsersQuery =
  z.infer<typeof getUsersQuerySchema>;