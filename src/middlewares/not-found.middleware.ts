import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/app-error.js";

export function notFoundHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.path}`,
      404
    )
  );
}