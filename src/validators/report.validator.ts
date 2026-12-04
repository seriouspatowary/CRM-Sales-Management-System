import { z } from "zod";

import {
  paginationSchema,
} from "./common.validator.js";

const dateSchema = z.string()
  .date()
  .transform(value => new Date(value));

const reportDateFields = {
  fromDate: dateSchema.optional(),
  toDate: dateSchema.optional(),
};

export const getReportQuerySchema = z.object({
  ...reportDateFields,
}).strict().refine(
  data =>
    !data.fromDate ||
    !data.toDate ||
    data.fromDate <= data.toDate,
  {
    message: "To date must be on or after from date",
    path: ["toDate"],
  }
);

export const getTeamPerformanceQuerySchema = z.object({
  ...reportDateFields,
  ...paginationSchema.shape,
}).strict().refine(
  data =>
    !data.fromDate ||
    !data.toDate ||
    data.fromDate <= data.toDate,
  {
    message: "To date must be on or after from date",
    path: ["toDate"],
  }
);

export type GetReportQuery =
  z.infer<typeof getReportQuerySchema>;

export type GetTeamPerformanceQuery =
  z.infer<typeof getTeamPerformanceQuerySchema>;