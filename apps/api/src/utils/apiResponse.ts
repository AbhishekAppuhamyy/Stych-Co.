import {
  buildPaginationMeta,
  type ApiErrorResponse,
  type ApiSuccessResponse,
  type ErrorCode,
  type PaginatedApiResponse,
  type ValidationFieldError,
} from "@stychco/shared";
import type { Response } from "express";

function getRequestId(res: Response): string | undefined {
  return typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;
}

export function sendSuccess<TData, TMeta = Record<string, unknown>>(
  res: Response,
  data: TData,
  meta?: TMeta,
  statusCode = 200,
): void {
  const requestId = getRequestId(res);
  const payload: ApiSuccessResponse<TData, TMeta> = {
    success: true,
    data,
    ...(meta !== undefined ? { meta } : {}),
    ...(requestId ? { requestId } : {}),
  };
  res.status(statusCode).json(payload);
}

export function sendCreated<TData, TMeta = Record<string, unknown>>(
  res: Response,
  data: TData,
  meta?: TMeta,
): void {
  sendSuccess(res, data, meta, 201);
}

export function sendAccepted<TData, TMeta = Record<string, unknown>>(
  res: Response,
  data: TData,
  meta?: TMeta,
): void {
  sendSuccess(res, data, meta, 202);
}

export function sendNoContent(res: Response): void {
  res.status(204).end();
}

export function sendPaginated<TItem>(
  res: Response,
  items: TItem[],
  pagination: { page: number; limit: number; total: number },
): void {
  const requestId = getRequestId(res);
  const payload: PaginatedApiResponse<TItem> = {
    success: true,
    data: items,
    meta: {
      pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
    },
    ...(requestId ? { requestId } : {}),
  };
  res.status(200).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: ErrorCode | (string & {}),
  message: string,
  details?: ValidationFieldError[],
): void {
  const requestId = getRequestId(res);
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
    ...(requestId ? { requestId } : {}),
  };
  res.status(statusCode).json(payload);
}
