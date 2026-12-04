import type { Request, Response } from "express";

import * as leadService from "../services/lead.service.js";

import { sendResponse } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

import type {
  CreateLeadInput,
  GetLeadsQuery,
  UpdateLeadInput,
  UpdateLeadStatusInput,
  AssignLeadInput,
} from "../validators/lead.validator.js";
import * as leadConversionService from "../services/lead-conversion.service.js";

import type {
  ConvertLeadInput,
} from "../validators/lead-conversion.validator.js";


export async function createLead(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const input = res.locals.validated.body as CreateLeadInput;

  const lead = await leadService.createLead(input, req.auth);

  sendResponse(res, 201, "Lead created successfully", lead);
}


export async function getLeads(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetLeadsQuery;

  const result = await leadService.getLeads(query, req.auth);

  sendResponse(
    res,
    200,
    "Leads fetched successfully",
    result.leads,
    result.pagination
  );
}


export async function getLeadById(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const lead = await leadService.getLeadById(id, req.auth);

  sendResponse(res, 200, "Lead fetched successfully", lead);
}


export async function updateLead(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateLeadInput;

  const lead = await leadService.updateLead(
    id,
    input,
    req.auth
  );

  sendResponse(res, 200, "Lead updated successfully", lead);
}


export async function updateLeadStatus(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateLeadStatusInput;

  const lead = await leadService.updateLeadStatus(
    id,
    input,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Lead status updated successfully",
    lead
  );
}


export async function assignLead(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as AssignLeadInput;

  const lead = await leadService.assignLead(
    id,
    input,
    req.auth
  );

  sendResponse(res, 200, "Lead assigned successfully", lead);
}


export async function deleteLead(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  await leadService.deleteLead(id, req.auth);

  sendResponse(res, 200, "Lead deleted successfully");
}


export async function convertLead(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as ConvertLeadInput;

  const result = await leadConversionService.convertLead(
    id,
    input,
    req.auth
  );

  sendResponse(
    res,
    201,
    "Lead converted successfully",
    result
  );
}
