import { describe, expect, it } from "vitest";
import {
  API_VERSION,
  API_VERSION_PREFIX,
  isApiErrorResponse,
  isApiSuccessResponse,
  type ApiResponse,
  type ServiceStatusData,
} from "../src/index.js";

describe("@stychco/shared API contracts", () => {
  it("exports version constants", () => {
    expect(API_VERSION).toBe("v1");
    expect(API_VERSION_PREFIX).toBe("/api/v1");
  });

  it("distinguishes success and error responses", () => {
    const ok: ApiResponse<ServiceStatusData> = {
      success: true,
      data: { service: "stychco-api", status: "running" },
    };
    const err: ApiResponse<ServiceStatusData> = {
      success: false,
      error: { code: "NOT_FOUND", message: "Resource not found" },
    };

    expect(isApiSuccessResponse(ok)).toBe(true);
    expect(isApiErrorResponse(ok)).toBe(false);
    expect(isApiErrorResponse(err)).toBe(true);
    expect(isApiSuccessResponse(err)).toBe(false);
  });
});
