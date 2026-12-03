import type { Response, CookieOptions } from "express";
import { env } from "../config/env.js";

export const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth",
};

export function setRefreshTokenCookie(
  res: Response,
  token: string,
  expiresAt: Date
): void {

  res.cookie(REFRESH_TOKEN_COOKIE_NAME, token, {
    ...cookieOptions,
    expires: expiresAt,
  });
}

export function clearRefreshTokenCookie(
  res: Response
): void {

  res.clearCookie(
    REFRESH_TOKEN_COOKIE_NAME,
    cookieOptions
  );
}