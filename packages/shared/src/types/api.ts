export const API_VERSION = "v1" as const;
export const API_VERSION_PREFIX = "/api/v1" as const;

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface ServiceStatusData {
  service: string;
  status: "running";
}

export interface ApiRootData {
  service: string;
  version: typeof API_VERSION;
  status: "running";
}

export function isApiSuccessResponse<T>(
  response: ApiResponse<T>,
): response is ApiSuccessResponse<T> {
  return response.success === true;
}

export function isApiErrorResponse<T>(response: ApiResponse<T>): response is ApiErrorResponse {
  return response.success === false;
}
