import { z } from "zod";

import { DealStage } from "../constants/deal.constants.js";

import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
  searchSchema,
} from "./common.validator.js";

const nameSchema = z.string().trim().min(2).max(150);

const monetaryPattern = /^\d{1,15}(\.\d{1,2})?$/;

function toMinorUnits(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");

  return (
    BigInt(whole) * BigInt(100) +
    BigInt(fraction.padEnd(2, "0"))
  );
}

const valueSchema = z
  .string()
  .trim()
  .regex(
    monetaryPattern,
    "Deal value must be a valid monetary amount"
  )
  .refine(
    (value) =>
      monetaryPattern.test(value) &&
      toMinorUnits(value) > BigInt(0),
    "Deal value must be greater than zero"
  );

const probabilitySchema = z
  .number()
  .min(0)
  .max(100);

const descriptionSchema = z.string().trim().max(2000);

const dateSchema = z
  .string()
  .date()
  .transform((value) => new Date(value));

const expectedClosingDateSchema = dateSchema.refine(
  (date) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    return date >= today;
  },
  "Expected closing date cannot be in the past"
);

export const createDealSchema = z
  .object({
    name: nameSchema,
    customerId: objectIdSchema,
    assignedTo: objectIdSchema.optional(),
    value: valueSchema,
    probability: probabilitySchema.default(10),
    expectedClosingDate: expectedClosingDateSchema,
    description: descriptionSchema.optional(),
  })
  .strict();

export const updateDealSchema = z
  .object({
    name: nameSchema.optional(),
    value: valueSchema.optional(),
    probability: probabilitySchema.optional(),
    expectedClosingDate: expectedClosingDateSchema.optional(),
    description: descriptionSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const updateDealStageSchema = z
  .object({
    stage: z.nativeEnum(DealStage),
    lostReason: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.stage === DealStage.LOST && !data.lostReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Lost reason is required",
        path: ["lostReason"],
      });
    }

    if (
      data.stage !== DealStage.LOST &&
      data.lostReason !== undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Lost reason is only allowed for lost deals",
        path: ["lostReason"],
      });
    }
  });

export const assignDealSchema = z
  .object({
    assignedTo: objectIdSchema,
  })
  .strict();

export const getDealsQuerySchema = z
  .object({
    ...paginationSchema.shape,
    ...sortSchema.shape,
    ...searchSchema.shape,

    stage: z.nativeEnum(DealStage).optional(),

    status: z.enum(["OPEN", "WON", "LOST"]).optional(),

    assignedTo: objectIdSchema.optional(),

    customerId: objectIdSchema.optional(),

    leadId: objectIdSchema.optional(),

    minValue: valueSchema.optional(),

    maxValue: valueSchema.optional(),

    fromDate: dateSchema.optional(),

    toDate: dateSchema.optional(),

    closingFromDate: dateSchema.optional(),

    closingToDate: dateSchema.optional(),

    sortBy: z
      .enum([
        "name",
        "value",
        "probability",
        "expectedClosingDate",
        "createdAt",
        "updatedAt",
      ])
      .default("createdAt"),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.minValue !== undefined &&
      data.maxValue !== undefined &&
      monetaryPattern.test(data.minValue) &&
      monetaryPattern.test(data.maxValue) &&
      toMinorUnits(data.minValue) >
        toMinorUnits(data.maxValue)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "minValue cannot be greater than maxValue",
        path: ["minValue"],
      });
    }

    if (
      data.fromDate &&
      data.toDate &&
      data.fromDate > data.toDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "fromDate cannot be greater than toDate",
        path: ["fromDate"],
      });
    }

    if (
      data.closingFromDate &&
      data.closingToDate &&
      data.closingFromDate > data.closingToDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "closingFromDate cannot be greater than closingToDate",
        path: ["closingFromDate"],
      });
    }
  });

export type CreateDealInput = z.infer<typeof createDealSchema>;

export type UpdateDealInput = z.infer<typeof updateDealSchema>;

export type UpdateDealStageInput = z.infer<
  typeof updateDealStageSchema
>;

export type AssignDealInput = z.infer<typeof assignDealSchema>;

export type GetDealsQuery = z.infer<typeof getDealsQuerySchema>;