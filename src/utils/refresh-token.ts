import {
  randomBytes,
  randomUUID,
  createHash,
} from "node:crypto";

import { env } from "../config/env.js";

export function generateRefreshToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function generateTokenFamilyId(): string {
  return randomUUID();
}

export function getRefreshTokenExpiry(): Date {
  const expiryInMs =
    env.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

  return new Date(Date.now() + expiryInMs);
}

export function isValidRefreshTokenFormat(
  token: unknown
): token is string {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}