import { ERROR_CODES } from "@stychco/shared";
import type { Request, Response } from "express";
import { sendError } from "../utils/apiResponse.js";

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, ERROR_CODES.NOT_FOUND, "Resource not found");
}
