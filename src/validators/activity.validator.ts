import { z } from "zod";

import {
  ActivityType,
  ActivityEntityType,
  ActivityDisplayStatus,
} from "../constants/activity.constants.js";

import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
  searchSchema,
} from "./common.validator.js";

const titleSchema = z
  .string()
  .trim()
  .min(2, "Title must contain at least 2 characters")
  .max(150);

const descriptionSchema = z
  .string()
  .trim()
  .max(2000);

const dueDateSchema = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine(
    (date) => date.getTime() >= Date.now(),
    "Due date cannot be in the past"
  );

const filterDateSchema = z
  .string()
  .date()
  .transform((value) => new Date(value));

export const createActivitySchema = z
  .object({
    type: z.nativeEnum(ActivityType),

    title: titleSchema,

    description: descriptionSchema.optional(),

    assignedTo: objectIdSchema.optional(),

    relatedEntityType: z.nativeEnum(ActivityEntityType),

    relatedEntityId: objectIdSchema,

    dueDate: dueDateSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.type !== ActivityType.NOTE &&
      !data.dueDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dueDate"],
        message: "Due date is required for scheduled activities",
      });
    }

    if (
      data.type === ActivityType.NOTE &&
      data.dueDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dueDate"],
        message: "Due date is not required for notes",
      });
    }
  });

export const updateActivitySchema = z
  .object({
    title: titleSchema.optional(),

    description: descriptionSchema.optional(),

    dueDate: dueDateSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const getActivitiesQuerySchema = z
  .object({
    ...paginationSchema.shape,
    ...sortSchema.shape,
    ...searchSchema.shape,

    type: z.nativeEnum(ActivityType).optional(),

    status: z.nativeEnum(ActivityDisplayStatus).optional(),

    assignedTo: objectIdSchema.optional(),

    relatedEntityType: z
      .nativeEnum(ActivityEntityType)
      .optional(),

    relatedEntityId: objectIdSchema.optional(),

    fromDate: filterDateSchema.optional(),

    toDate: filterDateSchema.optional(),

    dueFromDate: filterDateSchema.optional(),

    dueToDate: filterDateSchema.optional(),

    sortBy: z
      .enum([
        "title",
        "dueDate",
        "createdAt",
        "updatedAt",
        "completedAt",
      ])
      .default("createdAt"),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.fromDate &&
      data.toDate &&
      data.fromDate > data.toDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toDate"],
        message: "To date must be on or after from date",
      });
    }

    if (
      data.dueFromDate &&
      data.dueToDate &&
      data.dueFromDate > data.dueToDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dueToDate"],
        message: "Due to date must be on or after due from date",
      });
    }

    if (
      data.relatedEntityId &&
      !data.relatedEntityType
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["relatedEntityType"],
        message: "Related entity type is required with entity ID",
      });
    }
  });

export type CreateActivityInput = z.infer<
  typeof createActivitySchema
>;

export type UpdateActivityInput = z.infer<
  typeof updateActivitySchema
>;

export type GetActivitiesQuery = z.infer<
  typeof getActivitiesQuerySchema
>;