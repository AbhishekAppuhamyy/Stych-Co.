import { Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { createLogger, redactConnectionStrings } from "../../src/lib/logger.js";

describe("Structured Pino logger & sensitive data redaction", () => {
  it("emits structured JSON with UTC ISO timestamp, service, and environment while redacting sensitive fields", () => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });

    const logger = createLogger({
      level: "debug",
      environment: "test",
      destination: stream,
    });

    logger.info(
      {
        event: "security_redaction_test",
        password: "SYNTHETIC_PASSWORD_123",
        authorization: "Bearer SYNTHETIC_JWT_456",
        cookie: "session=SYNTHETIC_COOKIE_789",
        accessToken: "SYNTHETIC_ACCESS_TOKEN",
        refreshToken: "SYNTHETIC_REFRESH_TOKEN",
        databaseUrl: "postgresql://stychco_app:SYNTHETIC_DB_PASS@127.0.0.1:5434/stychco_dev",
        apiKey: "SYNTHETIC_API_KEY",
        email: "customer@example.test",
        nested: {
          password: "SYNTHETIC_NESTED_PASSWORD",
          token: "SYNTHETIC_NESTED_TOKEN",
        },
      },
      "Test log entry",
    );

    const output = chunks.join("");
    const parsed = JSON.parse(output) as Record<string, unknown>;

    expect(parsed.service).toBe("stychco-api");
    expect(parsed.environment).toBe("test");
    expect(parsed.level).toBe("info");
    expect(typeof parsed.time).toBe("string");
    expect(String(parsed.time)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    expect(output).not.toContain("SYNTHETIC_PASSWORD_123");
    expect(output).not.toContain("SYNTHETIC_JWT_456");
    expect(output).not.toContain("SYNTHETIC_COOKIE_789");
    expect(output).not.toContain("SYNTHETIC_ACCESS_TOKEN");
    expect(output).not.toContain("SYNTHETIC_REFRESH_TOKEN");
    expect(output).not.toContain("SYNTHETIC_DB_PASS");
    expect(output).not.toContain("SYNTHETIC_API_KEY");
    expect(output).not.toContain("customer@example.test");
    expect(output).not.toContain("SYNTHETIC_NESTED_PASSWORD");
    expect(output).not.toContain("SYNTHETIC_NESTED_TOKEN");
    expect(parsed.password).toBe("[REDACTED]");
    expect(parsed.databaseUrl).toBe("[REDACTED]");
  });

  it("redacts PostgreSQL credentials embedded inside arbitrary error strings", () => {
    const raw =
      "Connection failed for postgresql://stychco_app:SYNTHETIC_PASS_999@127.0.0.1:5434/stychco_dev";
    const sanitized = redactConnectionStrings(raw);

    expect(sanitized).not.toContain("SYNTHETIC_PASS_999");
    expect(sanitized).not.toContain("stychco_app");
    expect(sanitized).toContain("postgresql://[REDACTED]:[REDACTED]@127.0.0.1:5434/stychco_dev");
  });
});
