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
      LOG_LEVEL: "info",
      DATABASE_URL: undefined,
      MIGRATION_DATABASE_URL: undefined,
      TEST_DATABASE_URL: undefined,
      DB_POOL_MAX: 10,
      DB_CONNECTION_TIMEOUT_MS: 5000,
      DB_STATEMENT_TIMEOUT_MS: 30000,
    });
  });

  it("loads valid explicit production configuration", () => {
    const config = loadEnv({
      NODE_ENV: "production",
      HOST: "0.0.0.0",
      PORT: "8080",
      STOREFRONT_URL: "https://stychandco.lk",
      ADMIN_URL: "https://admin.stychandco.lk",
      DATABASE_URL:
        "postgresql://stychco_app:synthetic_pass@db.internal:5432/stychco_prod?sslmode=require",
    });

    expect(config).toMatchObject({
      NODE_ENV: "production",
      HOST: "0.0.0.0",
      PORT: 8080,
      STOREFRONT_URL: "https://stychandco.lk",
      ADMIN_URL: "https://admin.stychandco.lk",
      LOG_LEVEL: "info",
      DB_POOL_MAX: 10,
    });
  });

  it("rejects missing production settings (including DATABASE_URL) instead of inheriting development defaults", () => {
    expect(() => loadEnv({ NODE_ENV: "production" })).toThrow(EnvValidationError);
    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "8080",
        STOREFRONT_URL: "https://stychandco.lk",
        ADMIN_URL: "https://admin.stychandco.lk",
      }),
    ).toThrow(EnvValidationError);
  });

  it("rejects non-HTTPS and loopback origins in production", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "http://stychandco.lk",
        ADMIN_URL: "https://admin.stychandco.lk",
        DATABASE_URL:
          "postgresql://stychco_app:synthetic@db.internal:5432/stychco_prod?sslmode=require",
      }),
    ).toThrow(EnvValidationError);

    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "https://localhost:3000",
        ADMIN_URL: "https://admin.stychandco.lk",
        DATABASE_URL:
          "postgresql://stychco_app:synthetic@db.internal:5432/stychco_prod?sslmode=require",
      }),
    ).toThrow(EnvValidationError);
  });

  it("rejects sslmode=disable and TEST_DATABASE_URL in production and rejects identical dev/test DB URLs", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "https://stychandco.lk",
        ADMIN_URL: "https://admin.stychandco.lk",
        DATABASE_URL:
          "postgresql://stychco_app:synthetic@db.internal:5432/stychco_prod?sslmode=disable",
      }),
    ).toThrow(EnvValidationError);

    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: "5000",
        STOREFRONT_URL: "https://stychandco.lk",
        ADMIN_URL: "https://admin.stychandco.lk",
        DATABASE_URL:
          "postgresql://stychco_app:synthetic@db.internal:5432/stychco_prod?sslmode=require",
        TEST_DATABASE_URL: "postgresql://stychco_app:synthetic@127.0.0.1:5434/stychco_test",
      }),
    ).toThrow(EnvValidationError);

    expect(() =>
      loadEnv({
        NODE_ENV: "development",
        DATABASE_URL: "postgresql://stychco_app:synthetic@127.0.0.1:5434/stychco_dev",
        TEST_DATABASE_URL: "postgresql://stychco_app:synthetic@127.0.0.1:5434/stychco_dev",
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

    let dbCaught: unknown;
    try {
      loadEnv({
        NODE_ENV: "development",
        DATABASE_URL: "mysql://user:SYNTHETIC_DB_PASS_777@127.0.0.1:3306/bad",
      });
    } catch (error) {
      dbCaught = error;
    }

    expect(dbCaught).toBeInstanceOf(EnvValidationError);
    expect((dbCaught as Error).message).not.toContain("SYNTHETIC_DB_PASS_777");
    expect((dbCaught as Error).message).toContain("DATABASE_URL");
  });

  it("rejects out-of-range and non-numeric port and pool values", () => {
    expect(() => loadEnv({ NODE_ENV: "development", PORT: "70000" })).toThrow(EnvValidationError);
    expect(() => loadEnv({ NODE_ENV: "development", PORT: "abc" })).toThrow(EnvValidationError);
    expect(() => loadEnv({ NODE_ENV: "development", DB_POOL_MAX: "0" })).toThrow(
      EnvValidationError,
    );
  });
});
