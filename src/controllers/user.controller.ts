import type { Request, Response } from "express";

import * as userService from "../services/user.service.js";
import { sendResponse } from "../utils/api-response.js";

import type {
  CreateUserInput,
  GetUsersQuery,
  UpdateUserInput,
  UpdateUserStatusInput,
} from "../validators/user.validator.js";


export async function createUser(
  _req: Request,
  res: Response
): Promise<void> {

  const input = res.locals.validated.body as CreateUserInput;

  const user = await userService.createUser(input);

  sendResponse(res, 201, "User created successfully", user);
}


export async function getUsers(
  _req: Request,
  res: Response
): Promise<void> {

  const query = res.locals.validated.query as GetUsersQuery;

  const result = await userService.getUsers(query);

  sendResponse(
    res,
    200,
    "Users fetched successfully",
    result.users,
    result.pagination
  );
}


export async function getUserById(
  _req: Request,
  res: Response
): Promise<void> {

  const { id } = res.locals.validated.params;

  const user = await userService.getUserById(id);

  sendResponse(res, 200, "User fetched successfully", user);
}


export async function updateUser(
  _req: Request,
  res: Response
): Promise<void> {

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateUserInput;

  const user = await userService.updateUser(id, input);

  sendResponse(res, 200, "User updated successfully", user);
}


export async function updateUserStatus(
  _req: Request,
  res: Response
): Promise<void> {

  const { id } = res.locals.validated.params;

  const input = res.locals.validated.body as UpdateUserStatusInput;

  const user = await userService.updateUserStatus(id, input);

  const message = input.isActive
    ? "User activated successfully"
    : "User deactivated successfully";

  sendResponse(res, 200, message, user);
}


export async function deleteUser(
  _req: Request,
  res: Response
): Promise<void> {

  const { id } = res.locals.validated.params;

  await userService.deleteUser(id);

  sendResponse(res, 200, "User deleted successfully");
}