import type { Request, Response } from "express";

import * as customerService from "../services/customer.service.js";

import { AppError } from "../utils/app-error.js";
import { sendResponse } from "../utils/api-response.js";

import type {
  CreateCustomerInput,
  GetCustomersQuery,
  UpdateCustomerInput,
} from "../validators/customer.validator.js";

export async function createCustomer(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const input = res.locals.validated.body as CreateCustomerInput;

  const customer = await customerService.createCustomer(
    input,
    req.auth
  );

  sendResponse(
    res,
    201,
    "Customer created successfully",
    customer
  );
}

export async function getCustomers(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const query = res.locals.validated.query as GetCustomersQuery;

  const result = await customerService.getCustomers(
    query,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Customers fetched successfully",
    result.customers,
    result.pagination
  );
}

export async function getCustomerById(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const customer = await customerService.getCustomerById(
    id,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Customer fetched successfully",
    customer
  );
}

export async function updateCustomer(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateCustomerInput;

  const customer = await customerService.updateCustomer(
    id,
    input,
    req.auth
  );

  sendResponse(
    res,
    200,
    "Customer updated successfully",
    customer
  );
}

export async function deleteCustomer(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const { id } = res.locals.validated.params;

  await customerService.deleteCustomer(id, req.auth);

  sendResponse(
    res,
    200,
    "Customer deleted successfully"
  );
}