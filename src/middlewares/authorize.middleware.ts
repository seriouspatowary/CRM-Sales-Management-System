import type {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from "express";

import { AppError } from "../utils/app-error.js";
import { PermissionName } from "../constants/permission.constants.js";

export function authorizePermissions(
  ...requiredPermissions: PermissionName[]
): RequestHandler {

  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {

    if (!req.auth) {
      throw new AppError("Authentication required", 401);
    }

    const userPermissions = new Set(req.auth.permissions);

    const hasPermission = requiredPermissions.every(
      (permission) => userPermissions.has(permission)
    );

    if (!hasPermission) {
      throw new AppError("Insufficient permissions", 403);
    }

    next();
  };
}