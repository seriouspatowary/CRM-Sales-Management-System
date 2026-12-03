import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";

import { verifyAccessToken } from "../utils/jwt.js";
import { AppError } from "../utils/app-error.js";
import { getUserAccess } from "../services/rbac.service.js";

import type { AuthUser } from "../types/auth.types.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {

  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new AppError("Access token required", 401);
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    throw new AppError("Access token required", 401);
  }

  const decoded = verifyAccessToken(token);

  // TODO: Cache user, session and RBAC data in Redis to reduce
  // database load, with proper cache invalidation.

  const [user, activeSession] = await Promise.all([
    User.findById(decoded.sub)
      .select("isActive")
      .lean(),

    RefreshToken.exists({
      userId: decoded.sub,
      familyId: decoded.familyId,
      usedAt: null,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }),
  ]);

  if (!user || !user.isActive) {
    throw new AppError("Account is unavailable", 401);
  }

  if (!activeSession) {
    throw new AppError("Session expired or revoked", 401);
  }

  const { roles, permissions } = await getUserAccess(
    decoded.sub
  );

  if (roles.length === 0) {
    throw new AppError("No role assigned to this user", 403);
  }

  req.auth = {
    ...decoded,
    roles,
    permissions,
  };

  next();
}