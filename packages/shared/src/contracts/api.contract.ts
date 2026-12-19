import type { ApiErrorResponse } from "./error.contract.js";
import type { PaginationMeta } from "./pagination.contract.js";

export interface ApiSuccessResponse<TData, TMeta = Record<string, unknown>> {
  success: true;
  data: TData;
  meta?: TMeta | undefined;
  requestId?: string | undefined;
}

export type PaginatedApiResponse<TItem> = ApiSuccessResponse<
  TItem[],
  { pagination: PaginationMeta }
>;

export type ApiResponse<TData, TMeta = Record<string, unknown>> =
  ApiSuccessResponse<TData, TMeta> | ApiErrorResponse;

export function isApiSuccessResponse<TData, TMeta = Record<string, unknown>>(
  response: ApiResponse<TData, TMeta>,
): response is ApiSuccessResponse<TData, TMeta> {
  return response.success === true;
}

export function isApiErrorResponse<TData, TMeta = Record<string, unknown>>(
  response: ApiResponse<TData, TMeta>,
): response is ApiErrorResponse {
  return response.success === false;
}
