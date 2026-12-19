import { formatZodErrors, hasForbiddenObjectKeys } from "@stychco/shared";
import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { ValidationError } from "../errors/AppError.js";

export interface ValidationSchemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
  headers?: z.ZodType;
}

export interface ValidatedRequestData<
  TBody = unknown,
  TParams = unknown,
  TQuery = unknown,
  THeaders = unknown,
> {
  body: TBody;
  params: TParams;
  query: TQuery;
  headers: THeaders;
}

export function validateRequest(schemas: ValidationSchemas) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validated: Partial<ValidatedRequestData> = {};

      if (schemas.body) {
        if (hasForbiddenObjectKeys(req.body)) {
          next(new ValidationError("Request body contains forbidden property keys"));
          return;
        }
        const parsed = await schemas.body.safeParseAsync(req.body);
        if (!parsed.success) {
          next(new ValidationError("Invalid request body", formatZodErrors(parsed.error)));
          return;
        }
        validated.body = parsed.data;
      }

      if (schemas.params) {
        const parsed = await schemas.params.safeParseAsync(req.params);
        if (!parsed.success) {
          next(new ValidationError("Invalid route parameters", formatZodErrors(parsed.error)));
          return;
        }
        validated.params = parsed.data;
      }

      if (schemas.query) {
        if (hasForbiddenObjectKeys(req.query)) {
          next(new ValidationError("Query parameters contain forbidden keys"));
          return;
        }
        const parsed = await schemas.query.safeParseAsync(req.query);
        if (!parsed.success) {
          next(new ValidationError("Invalid query parameters", formatZodErrors(parsed.error)));
          return;
        }
        validated.query = parsed.data;
      }

      if (schemas.headers) {
        const parsed = await schemas.headers.safeParseAsync(req.headers);
        if (!parsed.success) {
          next(new ValidationError("Invalid request headers", formatZodErrors(parsed.error)));
          return;
        }
        validated.headers = parsed.data;
      }

      res.locals.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}
