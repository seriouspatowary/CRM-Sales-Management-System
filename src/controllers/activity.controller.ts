import type { Request, Response } from "express";

import * as activityService from "../services/activity.service.js";

import { sendResponse } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

import type {
  CreateActivityInput,
  UpdateActivityInput,
  GetActivitiesQuery,
} from "../validators/activity.validator.js";

export async function createActivity(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const input: CreateActivityInput =
    res.locals.validated.body;

  const activity = await activityService.createActivity(
    input,
    req.auth
  );

  sendResponse(
    res,
    201,
    "Activity created successfully",
    activity
  );
}

export async function getActivities(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query: GetActivitiesQuery =
    res.locals.validated.query;

  const result = await activityService.getActivities(
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Activities fetched successfully",
    result.activities,
    result.pagination
  );
}

export async function getActivityById(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const activity = await activityService.getActivityById(
    id,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Activity fetched successfully",
    activity
  );
}

export async function updateActivity(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input: UpdateActivityInput =
    res.locals.validated.body;

  const activity = await activityService.updateActivity(
    id,
    input,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Activity updated successfully",
    activity
  );
}

export async function completeActivity(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const activity = await activityService.completeActivity(
    id,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Activity completed successfully",
    activity
  );
}

export async function deleteActivity(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  await activityService.deleteActivity(
    id,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Activity deleted successfully"
  );
}