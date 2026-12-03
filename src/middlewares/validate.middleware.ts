import type {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from "express";

import { z } from "zod";

interface ValidationSchema {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

export function validate(
  schema: ValidationSchema
): RequestHandler {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const validated: Record<string, unknown> = {};

    if (schema.body) {
      validated.body = schema.body.parse(req.body);
    }

    if (schema.params) {
      validated.params = schema.params.parse(req.params);
    }

    if (schema.query) {
      validated.query = schema.query.parse(req.query);
    }

    res.locals.validated = validated;

    next();
  };
}