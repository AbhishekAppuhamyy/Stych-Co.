import { ERROR_CODES, formatZodErrors } from "@stychco/shared";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError, mapPrismaError } from "../errors/AppError.js";
import { sendError } from "../utils/apiResponse.js";

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
}

function isMalformedJsonError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }

  const httpErr = err as SyntaxError & HttpLikeError & { body?: unknown };
  return (httpErr.status === 400 || httpErr.statusCode === 400) && "body" in httpErr;
}

function isPayloadTooLargeError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) {
    return false;
  }

  const httpErr = err as HttpLikeError;
  return (
    httpErr.type === "entity.too.large" || httpErr.status === 413 || httpErr.statusCode === 413
  );
}

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, ERROR_CODES.VALIDATION_ERROR, "Invalid request data", formatZodErrors(err));
    return;
  }

  const mappedPrisma = mapPrismaError(err);
  if (mappedPrisma) {
    sendError(
      res,
      mappedPrisma.statusCode,
      mappedPrisma.code,
      mappedPrisma.message,
      mappedPrisma.details,
    );
    return;
  }

  if (isMalformedJsonError(err)) {
    sendError(res, 400, ERROR_CODES.INVALID_JSON, "Malformed JSON request body");
    return;
  }

  if (isPayloadTooLargeError(err)) {
    sendError(res, 413, ERROR_CODES.PAYLOAD_TOO_LARGE, "Request body exceeds allowed size limit");
    return;
  }

  sendError(res, 500, ERROR_CODES.INTERNAL_SERVER_ERROR, "An unexpected error occurred");
}
