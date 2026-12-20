import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAuthRateLimiter } from "../../src/middleware/authRateLimit.js";
import {
  EmailService,
  InMemoryTestEmailProvider,
  LocalEmailProvider,
  ResendEmailProvider,
} from "../../src/services/email/email.service.js";
import {
  escapeHtml,
  renderEmailVerificationTemplate,
  renderPasswordChangedTemplate,
  renderPasswordResetTemplate,
} from "../../src/services/email/templates.js";

describe("Part 04.2 email delivery, templates, and auth rate limiting", () => {
  it("escapes HTML safely and renders editorial HTML + plain-text templates with trusted storefront URLs", () => {
    expect(escapeHtml(`<script>alert("xss")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
    );

    const verify = renderEmailVerificationTemplate({
      from: "stych&co <no-reply@stychandco.lk>",
      to: "customer@example.com",
      storefrontUrl: "https://stychandco.lk",
      token: "synthetic_verify_token_123456",
      expiresInHours: 24,
    });
    expect(verify.subject).toContain("stych&co");
    expect(verify.html).toContain(
      "https://stychandco.lk/verify-email?token=synthetic_verify_token_123456",
    );
    expect(verify.text).toContain(
      "https://stychandco.lk/verify-email?token=synthetic_verify_token_123456",
    );
    expect(verify.html).not.toContain("<script");

    const reset = renderPasswordResetTemplate({
      from: "stych&co <no-reply@stychandco.lk>",
      to: "customer@example.com",
      storefrontUrl: "https://stychandco.lk",
      token: "synthetic_reset_token_123456",
      expiresInMinutes: 30,
    });
    expect(reset.html).toContain(
      "https://stychandco.lk/reset-password?token=synthetic_reset_token_123456",
    );
    expect(reset.text).toContain("30 minutes");

    const changed = renderPasswordChangedTemplate({
      from: "stych&co <no-reply@stychandco.lk>",
      to: "customer@example.com",
      changedAtUtc: "2026-12-19T18:00:00.000Z",
    });
    expect(changed.html).toContain("2026-12-19T18:00:00.000Z");
    expect(changed.text).toContain("signed out");
  });

  it("writes local preview files safely via LocalEmailProvider and handles provider failures gracefully", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "stychco-email-test-"));
    try {
      const localProvider = new LocalEmailProvider(tempDir);
      const service = new EmailService(localProvider, {
        from: "stych&co <no-reply@stychandco.lk>",
        storefrontUrl: "http://localhost:3000",
        emailVerificationTtlHours: 24,
        passwordResetTtlMinutes: 30,
      });

      const result = await service.sendEmailVerification(
        "dev@example.com",
        "local_preview_token_123456",
      );
      expect(result.delivered).toBe(true);
      expect(result.provider).toBe("local");
      expect(result.previewPath).toBeDefined();

      const htmlContent = await fs.readFile(result.previewPath!, "utf8");
      expect(htmlContent).toContain("local_preview_token_123456");
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }

    // In-memory provider failure returns delivered: false without throwing
    const testProvider = new InMemoryTestEmailProvider();
    testProvider.shouldFail = true;
    const failingService = new EmailService(testProvider, {
      from: "stych&co <no-reply@stychandco.lk>",
      storefrontUrl: "http://localhost:3000",
      emailVerificationTtlHours: 24,
      passwordResetTtlMinutes: 30,
    });
    const failed = await failingService.sendPasswordReset(
      "dev@example.com",
      "tok_1234567890123456",
    );
    expect(failed).toEqual({ delivered: false, provider: "test" });

    // Resend provider uses mocked fetch without making real network calls
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ id: "re_mock_123" }), { status: 200 });
    const resend = new ResendEmailProvider("re_synthetic_key_12345", mockFetch);
    const sent = await resend.send(
      renderPasswordChangedTemplate({
        from: "stych&co <no-reply@stychandco.lk>",
        to: "member@example.com",
        changedAtUtc: "2026-12-19T18:00:00.000Z",
      }),
    );
    expect(sent).toEqual({ delivered: true, provider: "resend", messageId: "re_mock_123" });
  });

  it("enforces independent IP and account-based rate limits with HTTP 429 and Retry-After", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/limited",
      createAuthRateLimiter({
        policy: "test_login",
        ipMax: 10,
        accountMax: 2,
        windowMs: 60_000,
      }),
      (_req, res) => {
        res.status(200).json({ ok: true });
      },
    );

    const payload = { email: "Throttle.User@Example.com" };
    expect((await request(app).post("/limited").send(payload)).status).toBe(200);
    expect(
      (await request(app).post("/limited").send({ email: "throttle.user@example.com" })).status,
    ).toBe(200);

    const blocked = await request(app).post("/limited").send(payload);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(blocked.body).toMatchObject({
      success: false,
      error: { code: "RATE_LIMIT_EXCEEDED" },
    });
  });
});
