import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid MongoDB ObjectId");

export const idParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const paginationSchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});

export const sortSchema = z.object({
  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc"),
});

export const searchSchema = z.object({
  search: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional(),
});