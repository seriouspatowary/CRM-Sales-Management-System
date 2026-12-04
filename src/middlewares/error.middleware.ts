import type {
  Request,
  Response,
  NextFunction,
} from "express";

import mongoose from "mongoose";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  // Application errors
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // Zod validation errors
  if (error instanceof ZodError) {
    res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  // Invalid MongoDB ObjectId or field type
  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path}`,
    });
    return;
  }

  // Mongoose schema validation errors
  if (error instanceof mongoose.Error.ValidationError) {
    res.status(422).json({
      success: false,
      message: "Database validation failed",
      errors: Object.values(error.errors).map((err) => ({
        field: err.path,
        message: err.message,
      })),
    });
    return;
  }

  // MongoDB duplicate key error
  if (
    error instanceof mongoose.mongo.MongoServerError &&
    error.code === 11000
  ) {
    const fields = Object.keys(error.keyPattern ?? {});

    res.status(409).json({
      success: false,
      message: fields.length
        ? `Duplicate value for ${fields.join(", ")}`
        : "Record already exists",
    });
    return;
  }

  // Invalid JSON request body
  if (
    error instanceof SyntaxError &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
    return;
  }

  // Request payload too large
  if (
    error instanceof Error &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    res.status(413).json({
      success: false,
      message: "Request payload exceeds the maximum allowed size of 1 MB.",
    });
    return;
  }
    

  // Unexpected errors
  console.error("Unhandled application error", {
    method: req.method,
    path: req.path,
    errorName: error instanceof Error
      ? error.name
      : "UnknownError",
  });

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}