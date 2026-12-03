import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";

import { env } from "../config/env.js";
import { AppError } from "./app-error.js";

import type {
  AuthUser,
  AccessTokenInput,
} from "../types/auth.types.js";

const JWT_ISSUER = "crm-api";
const JWT_AUDIENCE = "crm-client";
const JWT_ALGORITHM = "HS256";

export function generateAccessToken(
  input: AccessTokenInput
): string {

  const header: jwt.JwtHeader = {
    alg: JWT_ALGORITHM,
    typ: "JWT",
  };

  const payload: AuthUser = {
    sub: input.userId,
    roles: input.roles,
    permissions: input.permissions,
    familyId: input.familyId,
    jti: randomUUID(),
    tokenType: "access",
  };

  const secret = env.JWT_ACCESS_SECRET;

  const options: SignOptions = {
    header,
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn:
      env.JWT_ACCESS_EXPIRY as SignOptions["expiresIn"],
  };

  return jwt.sign(payload, secret, options);
}

export function verifyAccessToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(
      token,
      env.JWT_ACCESS_SECRET,
      {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }
    );

    if (
      typeof decoded === "string" ||
      decoded.tokenType !== "access" ||
      typeof decoded.sub !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(decoded.sub) ||
      typeof decoded.jti !== "string" ||
      typeof decoded.familyId !== "string" ||
      typeof decoded.exp !== "number" ||
      !Array.isArray(decoded.roles) ||
      !decoded.roles.every(
        (role) => typeof role === "string"
      ) ||
      !Array.isArray(decoded.permissions) ||
      !decoded.permissions.every(
        (permission) => typeof permission === "string"
      )
    ) {
      throw new AppError("Invalid access token payload", 401);
    }

    return {
      sub: decoded.sub,
      roles: decoded.roles,
      permissions: decoded.permissions,
      familyId: decoded.familyId,
      jti: decoded.jti,
      tokenType: decoded.tokenType,
    };

  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError("Access token expired", 401);
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError("Invalid access token", 401);
    }

    throw error;
  }
}