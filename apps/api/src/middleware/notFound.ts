import type { ApiErrorResponse } from "@stychco/shared";
import type { Request, Response } from "express";

export function notFoundHandler(_req: Request, res: Response<ApiErrorResponse>): void {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Resource not found",
    },
  });
}
