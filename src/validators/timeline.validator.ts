import { z } from "zod";

import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

import {
  objectIdSchema,
  paginationSchema,
  sortSchema,
} from "./common.validator.js";

export const timelineParamsSchema = z.object({
  entityType: z.enum([
    TimelineEntityType.LEAD,
    TimelineEntityType.CUSTOMER,
    TimelineEntityType.DEAL,
  ]),

  entityId: objectIdSchema,
}).strict();

export const getTimelineQuerySchema = z.object({
  ...paginationSchema.shape,
  ...sortSchema.shape,

  action: z.nativeEnum(TimelineAction).optional(),

  fromDate: z.string().date()
    .transform(value => new Date(value))
    .optional(),

  toDate: z.string().date()
    .transform(value => new Date(value))
    .optional(),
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

export type TimelineParams =
  z.infer<typeof timelineParamsSchema>;

export type GetTimelineQuery =
  z.infer<typeof getTimelineQuerySchema>;