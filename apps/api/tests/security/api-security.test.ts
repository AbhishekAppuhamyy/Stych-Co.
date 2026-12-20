import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { startServer } from "../../src/server.js";

const devEnv = loadEnv({ NODE_ENV: "development" });
const prodEnv = loadEnv({
  NODE_ENV: "production",
  HOST: "127.0.0.1",
  PORT: "5050",
  STOREFRONT_URL: "https://stychandco.lk",
  ADMIN_URL: "https://admin.stychandco.lk",
  DATABASE_URL: "postgresql://stychco_app:synthetic@db.internal:5432/stychco_prod?sslmode=require",
  MFA_ENCRYPTION_KEY: "a".repeat(64),
  EMAIL_PROVIDER: "resend",
  EMAIL_FROM: "stych&co <no-reply@stychandco.lk>",
  RESEND_API_KEY: "synthetic_resend_key_placeholder",
});

describe("API HTTP security controls", () => {
  it("sets hardened security headers and removes X-Powered-By", async () => {
    const app = createApp(devEnv, { enableRateLimit: false });
    const res = await request(app).get("/api/v1/status");

    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
    expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(res.headers["permissions-policy"]).toContain("camera=()");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["strict-transport-security"]).toBeUndefined();
  });

  it("enables HSTS in production mode", async () => {
    const app = createApp(prodEnv, { enableRateLimit: false });
    const res = await request(app).get("/api/v1/status");

    expect(res.headers["strict-transport-security"]).toContain("max-age=63072000");
  });

  it("allows configured storefront and admin CORS origins", async () => {
    const app = createApp(devEnv, { enableRateLimit: false });

    const webRes = await request(app).get("/api/v1/status").set("Origin", "http://localhost:3000");
    expect(webRes.headers["access-control-allow-origin"]).toBe("http://localhost:3000");

    const adminRes = await request(app)
      .get("/api/v1/status")
      .set("Origin", "http://localhost:5173");
    expect(adminRes.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("does not reflect disallowed or arbitrary CORS origins", async () => {
    const app = createApp(prodEnv, { enableRateLimit: false });

    const evilRes = await request(app).get("/api/v1/status").set("Origin", "https://evil.example");
    expect(evilRes.headers["access-control-allow-origin"]).toBeUndefined();

    const devOriginRes = await request(app)
      .get("/api/v1/status")
      .set("Origin", "http://localhost:3000");
    expect(devOriginRes.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("returns 400 with safe message on malformed JSON", async () => {
    const app = createApp(devEnv, { enableRateLimit: false });

    const res = await request(app)
      .post("/api/v1/status")
      .set("Content-Type", "application/json")
      .send('{"broken": ');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    });
  });

  it("returns 413 on oversized request bodies", async () => {
    const app = createApp(devEnv, { enableRateLimit: false });
    const oversizedPayload = JSON.stringify({ data: "x".repeat(20_000) });

    const res = await request(app)
      .post("/api/v1/status")
      .set("Content-Type", "application/json")
      .send(oversizedPayload);

    expect(res.status).toBe(413);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body exceeds allowed size limit",
      },
    });
  });

  it("sanitizes unexpected internal errors without exposing stack traces or file paths", async () => {
    const app = express();
    app.get("/boom", () => {
      throw new Error("Sensitive internal failure at C:\\secret\\db.ts");
    });
    app.use(errorHandler);

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred",
      },
    });
    expect(JSON.stringify(res.body)).not.toContain("C:\\secret");
    expect(JSON.stringify(res.body)).not.toContain("stack");
  });

  it("enforces rate limiting with safe 429 JSON responses", async () => {
    const app = createApp(devEnv, { enableRateLimit: true, rateLimitMax: 2 });

    expect((await request(app).get("/api/v1/status")).status).toBe(200);
    expect((await request(app).get("/api/v1/status")).status).toBe(200);

    const blocked = await request(app).get("/api/v1/status");
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: "Too many requests, please try again later",
      },
    });
  });

  it("starts, shuts down gracefully, and fails cleanly on port conflict", async () => {
    const running = await startServer({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "5091",
      STOREFRONT_URL: "http://localhost:3000",
      ADMIN_URL: "http://localhost:5173",
    });

    try {
      await expect(
        startServer({
          NODE_ENV: "test",
          HOST: "127.0.0.1",
          PORT: "5091",
          STOREFRONT_URL: "http://localhost:3000",
          ADMIN_URL: "http://localhost:5173",
        }),
      ).rejects.toThrow();
    } finally {
      await running.shutdown("TEST");
    }
  });
});
