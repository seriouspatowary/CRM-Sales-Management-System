import type { Request, Response } from "express";

import * as dealService from "../services/deal.service.js";

import { AppError } from "../utils/app-error.js";
import { sendResponse } from "../utils/api-response.js";

import type {
  CreateDealInput,
  GetDealsQuery,
  UpdateDealInput,
  UpdateDealStageInput,
  AssignDealInput,
} from "../validators/deal.validator.js";

export async function createDeal(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const input = res.locals.validated.body as CreateDealInput;

  const deal = await dealService.createDeal(input, req.auth);

  sendResponse(res, 201, "Deal created successfully", deal);
}

export async function getDeals(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetDealsQuery;

  const result = await dealService.getDeals(query, req.auth);

  sendResponse(
    res,
    200,
    "Deals fetched successfully",
    result.deals,
    result.pagination
  );
}

export async function getDealById(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const deal = await dealService.getDealById(id, req.auth);

  sendResponse(res, 200, "Deal fetched successfully", deal);
}

export async function updateDeal(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateDealInput;

  const deal = await dealService.updateDeal(
    id,
    input,
    req.auth
  );

  sendResponse(res, 200, "Deal updated successfully", deal);
}

export async function updateDealStage(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input =
    res.locals.validated.body as UpdateDealStageInput;

  const deal = await dealService.updateDealStage(
    id,
    input,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Deal stage updated successfully",
    deal
  );
}

export async function assignDeal(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as AssignDealInput;

  const deal = await dealService.assignDeal(
    id,
    input,
    req.auth
  );

  sendResponse(res, 200, "Deal assigned successfully", deal);
}