import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";

const testEnv = loadEnv({ NODE_ENV: "test" });

describe("Health and readiness endpoints", () => {
  it("GET /health/live returns 200 and attaches X-Request-Id header", async () => {
    const app = createApp(testEnv, { enableRateLimit: false });
    const res = await request(app).get("/health/live");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeDefined();
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        status: "live",
      },
    });
  });

  it("GET /health/ready returns 200 when database readiness probe succeeds", async () => {
    const app = createApp(testEnv, {
      enableRateLimit: false,
      checkDatabaseReadiness: async () => true,
    });

    const res = await request(app).get("/health/ready");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        status: "ready",
        database: "connected",
      },
    });
  });

  it("GET /health/ready returns 503 when database is unavailable and recovers cleanly when restored", async () => {
    let available = false;
    const app = createApp(testEnv, {
      enableRateLimit: false,
      checkDatabaseReadiness: async () => available,
    });

    const downRes = await request(app).get("/health/ready");
    expect(downRes.status).toBe(503);
    expect(downRes.body).toMatchObject({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Required database dependency is unavailable",
      },
    });
    expect(JSON.stringify(downRes.body)).not.toMatch(/postgresql|password|stack|5434/i);

    available = true;
    const recoveredRes = await request(app).get("/health/ready");
    expect(recoveredRes.status).toBe(200);
    expect(recoveredRes.body.data.status).toBe("ready");
  });
});
