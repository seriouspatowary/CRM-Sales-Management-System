import type { Request, Response } from "express";

import * as timelineService from "../services/timeline.service.js";

import { sendResponse } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

import type {
  TimelineParams,
  GetTimelineQuery,
} from "../validators/timeline.validator.js";

export async function getTimeline(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const params = res.locals.validated.params as TimelineParams;

  const query = res.locals.validated.query as GetTimelineQuery;

  const result = await timelineService.getTimeline(
    params,
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Timeline fetched successfully",
    result.timeline,
    result.pagination
  );
}