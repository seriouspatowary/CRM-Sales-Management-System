import type { Request, Response } from "express";

import * as authService from "../services/auth.service.js";

import { sendResponse } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

import {
  REFRESH_TOKEN_COOKIE_NAME,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from "../utils/cookie.js";

import type { LoginInput } from "../validators/auth.validator.js";

export async function login(
  req: Request,
  res: Response
): Promise<void> {

  const input = res.locals.validated.body as LoginInput;

  const result = await authService.login(input);

  setRefreshTokenCookie(
    res,
    result.refreshToken,
    result.refreshTokenExpiresAt
  );

  sendResponse(res, 200, "Login successful", {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      roles: result.user.roles,
    },
    accessToken: result.accessToken,
  });
}

export async function refresh(
  req: Request,
  res: Response
): Promise<void> {

  const refreshToken =
    req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

  const result = await authService.refresh(refreshToken);

  setRefreshTokenCookie(
    res,
    result.refreshToken,
    result.refreshTokenExpiresAt
  );

  sendResponse(res, 200, "Token refreshed successfully", {
    accessToken: result.accessToken,
  });
}

export async function logout(
  req: Request,
  res: Response
): Promise<void> {

  const refreshToken =
    req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

  await authService.logout(refreshToken);

  clearRefreshTokenCookie(res);

  sendResponse(res, 200, "Logged out successfully");
}

export async function getMe(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.auth) {
    throw new AppError("Authentication required", 401);
  }

  const user = await authService.getMe(req.auth.sub);

  sendResponse(
    res,
    200,
    "Profile fetched successfully",
    user
  );
}