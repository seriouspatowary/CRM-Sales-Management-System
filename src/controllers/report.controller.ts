import type { Request, Response } from "express";

import * as reportService from "../services/report.service.js";

import { sendResponse } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

import type {
  GetReportQuery,
  GetTeamPerformanceQuery,
} from "../validators/report.validator.js";

export async function getDashboard(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetReportQuery;

  const result = await reportService.getDashboard(
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Dashboard fetched successfully",
    result
  );
}

export async function getPipeline(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetReportQuery;

  const result = await reportService.getPipeline(
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Sales pipeline fetched successfully",
    result
  );
}

export async function getTeamPerformance(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetTeamPerformanceQuery;

  const result = await reportService.getTeamPerformance(
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Team performance fetched successfully",
    result.members,
    result.pagination
  );
}