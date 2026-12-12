import { describe, expect, it } from "vitest";
import { EnvValidationError, loadEnv } from "../../src/config/env.js";

describe("API environment configuration validation", () => {
  it("loads safe local defaults in development", () => {
    const config = loadEnv({ NODE_ENV: "development" });

    expect(config).toEqual({
      NODE_ENV: "development",
      HOST: "127.0.0.1",
      PORT: 5000,
      STOREFRONT_URL: "http://localhost:3000",
      ADMIN_URL: "http://localhost:5173",
    });
  });

  it("loads valid explicit production configuration", () => {
    const config = loadEnv({
      NODE_ENV: "production",
      HOST: "0.0.0.0",
      PORT: "8080",
      STOREFRONT_URL: "https://stychandco.lk",
      ADMIN_URL: "https://admin.stychandco.lk",
    });

    expect(config).toEqual({
      NODE_ENV: "production",
      HOST: "0.0.0.0",
      PORT: 8080,
      STOREFRONT_URL: "https://stychandco.lk",
      ADMIN_URL: "https://admin.stychandco.lk",
    });
  });

  it("rejects missing production settings instead of inheriting development defaults", () => {
    expect(() => loadEnv({ NODE_ENV: "production" })).toThrow(EnvValidationError);
  });

  it("rejects non-HTTPS and loopback origins in production", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "http://stychandco.lk",
        ADMIN_URL: "https://admin.stychandco.lk",
      }),
    ).toThrow(EnvValidationError);

    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "https://localhost:3000",
        ADMIN_URL: "https://admin.stychandco.lk",
      }),
    ).toThrow(EnvValidationError);
  });

  it("rejects malformed URLs, paths, queries, and embedded credentials without echoing raw values", () => {
    const syntheticValue = "https://user:SYNTHETIC_SECRET_VALUE_999@evil.example/path?a=1";

    let caught: unknown;
    try {
      loadEnv({
        NODE_ENV: "development",
        STOREFRONT_URL: syntheticValue,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(EnvValidationError);
    expect((caught as Error).message).not.toContain("SYNTHETIC_SECRET_VALUE_999");
    expect((caught as Error).message).toContain("STOREFRONT_URL");
  });

  it("rejects out-of-range and non-numeric port values", () => {
    expect(() => loadEnv({ NODE_ENV: "development", PORT: "70000" })).toThrow(EnvValidationError);
    expect(() => loadEnv({ NODE_ENV: "development", PORT: "abc" })).toThrow(EnvValidationError);
  });
});
