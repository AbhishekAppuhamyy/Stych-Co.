import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";

const testEnv = loadEnv({ NODE_ENV: "test" });
const app = createApp(testEnv, { enableRateLimit: false });

describe("API foundational endpoints", () => {
  it("GET / returns service metadata in standard response contract", async () => {
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        version: "v1",
        status: "running",
      },
    });
    expect(typeof res.body.requestId).toBe("string");
  });

  it("GET /api/v1 returns version metadata", async () => {
    const res = await request(app).get("/api/v1");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        version: "v1",
        status: "running",
      },
    });
    expect(typeof res.body.requestId).toBe("string");
  });

  it("GET /api/v1/status returns minimal process availability without internal details", async () => {
    const res = await request(app).get("/api/v1/status");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        status: "running",
      },
    });
    expect(Object.keys(res.body.data)).toEqual(["service", "status"]);
  });

  it("returns 404 with standardized JSON error for unknown endpoints", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Resource not found",
      },
    });
  });
});
