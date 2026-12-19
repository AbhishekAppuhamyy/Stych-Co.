import type { ErrorCode } from "../constants/error-codes.js";

export interface ValidationFieldError {
  field: string;
  message: string;
  code?: string | undefined;
}

export interface ApiErrorDetail {
  code: ErrorCode | (string & {});
  message: string;
  details?: ValidationFieldError[] | undefined;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
  requestId?: string | undefined;
}
