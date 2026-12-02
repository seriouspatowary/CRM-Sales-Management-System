import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { ZodType } from "zod";

export function validate(schema: ZodType) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(result.error);
      return;
    }

    req.body = result.data;

    next();
  };
}