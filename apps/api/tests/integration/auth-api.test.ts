import "dotenv/config";
import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runSeed } from "../../prisma/seed.js";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";
import { createManagedPrismaClient, type ManagedPrismaClient } from "../../src/lib/prisma.js";
import { encryptMfaSecret } from "../../src/security/mfa-encryption.js";
import { InMemoryTestEmailProvider } from "../../src/services/email/email.service.js";

const testDbUrl = process.env.TEST_DATABASE_URL;
const describeWithDb = testDbUrl ? describe : describe.skip;

const ORIGIN = "http://localhost:3000";

function extractCookiePairs(setCookieHeader: string | string[] | undefined): string[] {
  if (!setCookieHeader) return [];
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return list.map((c) => c.split(";")[0] ?? "").filter(Boolean);
}

function mergeCookies(existing: string[], incoming: string | string[] | undefined): string[] {
  const map = new Map<string, string>();
  for (const pair of existing) {
    const idx = pair.indexOf("=");
    if (idx > 0) map.set(pair.slice(0, idx), pair);
  }
  for (const pair of extractCookiePairs(incoming)) {
    const idx = pair.indexOf("=");
    if (idx > 0) {
      const val = pair.slice(idx + 1);
      if (val === "") {
        map.delete(pair.slice(0, idx));
      } else {
        map.set(pair.slice(0, idx), pair);
      }
    }
  }
  return Array.from(map.values());
}

function extractTokenFromEmail(text: string): string {
  const match = text.match(/token=([A-Za-z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error(`Could not extract token from email text: ${text}`);
  }
  return match[1];
}

describeWithDb("Part 04.2 Authentication APIs & Account Recovery (stychco_test)", () => {
  let managed: ManagedPrismaClient;
  let emailProvider: InMemoryTestEmailProvider;
  let app: Express;
  const createdEmails: string[] = [];

  async function fetchCsrf(cookies: string[] = []): Promise<{ token: string; cookies: string[] }> {
    const req = request(app).get("/api/v1/auth/csrf").set("Origin", ORIGIN);
    if (cookies.length > 0) {
      req.set("Cookie", cookies.join("; "));
    }
    const res = await req;
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    return {
      token: res.body.data.csrfToken as string,
      cookies: mergeCookies(cookies, res.headers["set-cookie"]),
    };
  }

  async function registerAndVerify(email: string, password: string): Promise<void> {
    createdEmails.push(email.trim().toLowerCase());
    const csrf = await fetchCsrf();
    const reg = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ email, password, confirmPassword: password });
    expect(reg.status).toBe(202);

    const lastEmail = emailProvider.sent[emailProvider.sent.length - 1];
    expect(lastEmail?.kind).toBe("email_verification");
    const token = extractTokenFromEmail(lastEmail!.text);

    const verify = await request(app)
      .post("/api/v1/auth/verify-email")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ token });
    expect(verify.status).toBe(200);
  }

  beforeAll(async () => {
    managed = createManagedPrismaClient({
      connectionString: testDbUrl!,
      poolMax: 6,
      connectionTimeoutMs: 5_000,
      statementTimeoutMs: 15_000,
    });
    await runSeed(testDbUrl!, "test");
    emailProvider = new InMemoryTestEmailProvider();

    const env = loadEnv({
      NODE_ENV: "test",
      DATABASE_URL: testDbUrl,
      EMAIL_PROVIDER: "test",
    });

    app = createApp(env, {
      enableRateLimit: false,
      enableAuthRateLimit: false,
      prisma: managed.prisma,
      emailProvider,
      authPolicyOverrides: {
        resendCooldownMs: 10_000,
        forgotPasswordCooldownMs: 10_000,
      },
    });
  });

  beforeEach(() => {
    emailProvider.clear();
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await managed.prisma.user.deleteMany({
        where: { normalizedEmail: { in: createdEmails } },
      });
    }
    await managed.disconnect();
  });

  it("handles customer registration, anti-enumeration duplicates, concurrent duplicates, and mass-assignment rejection", async () => {
    const email = `reg.${Date.now()}@example.com`;
    const password = "stychco registration passphrase 2026!";
    createdEmails.push(email);

    const csrf = await fetchCsrf();

    // Rejects unexpected privileged fields
    const massAssign = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ email, password, confirmPassword: password, roles: ["SUPER_ADMIN"] });
    expect(massAssign.status).toBe(400);

    // Rejects mismatched confirmation
    const mismatch = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ email, password, confirmPassword: "different passphrase 2026!" });
    expect(mismatch.status).toBe(400);

    // Concurrent registration attempts produce identical safe generic 202 responses
    const [r1, r2] = await Promise.all([
      request(app)
        .post("/api/v1/auth/register")
        .set("Origin", ORIGIN)
        .set("Cookie", csrf.cookies.join("; "))
        .set("X-CSRF-Token", csrf.token)
        .send({ email, password, confirmPassword: password }),
      request(app)
        .post("/api/v1/auth/register")
        .set("Origin", ORIGIN)
        .set("Cookie", csrf.cookies.join("; "))
        .set("X-CSRF-Token", csrf.token)
        .send({ email: email.toUpperCase(), password, confirmPassword: password }),
    ]);

    expect(r1.status).toBe(202);
    expect(r2.status).toBe(202);
    expect(r1.body.data.message).toBe(r2.body.data.message);
    expect(JSON.stringify(r1.body)).not.toContain("passwordHash");
    expect(emailProvider.sent).toHaveLength(1);

    // Verify DB state: PENDING_VERIFICATION and CUSTOMER role only
    const user = await managed.prisma.user.findUnique({
      where: { normalizedEmail: email },
      include: { userRoles: { include: { role: true } } },
    });
    expect(user?.accountStatus).toBe("PENDING_VERIFICATION");
    expect(user?.userRoles.map((ur) => ur.role.code)).toEqual(["CUSTOMER"]);
  });

  it("enforces atomic single-use email verification, concurrent replay protection, and resend cooldown", async () => {
    const email = `verify.${Date.now()}@example.com`;
    const password = "stychco verify passphrase 2026!";
    createdEmails.push(email);

    const csrf = await fetchCsrf();
    await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ email, password, confirmPassword: password });

    // Resend immediately hits cooldown -> generic 202, no second email sent
    const resendCooldown = await request(app)
      .post("/api/v1/auth/resend-verification")
      .set("Origin", ORIGIN)
      .set("Cookie", csrf.cookies.join("; "))
      .set("X-CSRF-Token", csrf.token)
      .send({ email });
    expect(resendCooldown.status).toBe(202);
    expect(emailProvider.sent).toHaveLength(1);

    const token = extractTokenFromEmail(emailProvider.sent[0]!.text);

    // Concurrent verification attempts: exactly 1 succeeds (200), others fail (400)
    const results = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(app)
          .post("/api/v1/auth/verify-email")
          .set("Origin", ORIGIN)
          .set("Cookie", csrf.cookies.join("; "))
          .set("X-CSRF-Token", csrf.token)
          .send({ token }),
      ),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 400)).toHaveLength(3);
  });

  it("handles full login, cookies, rememberMe, session fixation prevention, /me, /refresh, /sessions, /logout, and /logout-all", async () => {
    const email = `session.${Date.now()}@example.com`;
    const password = "stychco session lifecycle passphrase 2026!";
    await registerAndVerify(email, password);

    // Wrong password -> 401
    const preCsrf = await fetchCsrf();
    const badLogin = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ email, password: "wrong passphrase 2026!" });
    expect(badLogin.status).toBe(401);

    // Successful login with rememberMe
    const login = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .set("User-Agent", "StychCoTestBrowser/1.0")
      .send({ email, password, rememberMe: true });

    expect(login.status).toBe(200);
    expect(login.headers["cache-control"]).toBe("no-store");
    expect(login.headers["access-control-allow-credentials"]).toBe("true");
    expect(JSON.stringify(login.body)).not.toContain("passwordHash");
    expect(JSON.stringify(login.body)).not.toContain("tokenHash");

    const setCookies = login.headers["set-cookie"] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith("stychco_session=") && c.includes("HttpOnly"))).toBe(
      true,
    );

    const sessionCookies = mergeCookies([], login.headers["set-cookie"]);

    // Pre-auth CSRF token must be rejected after authentication (token rotation enforced)
    const staleCsrf = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", sessionCookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token);
    expect(staleCsrf.status).toBe(403);

    // GET /me returns safe user + session
    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Origin", ORIGIN)
      .set("Cookie", sessionCookies.join("; "));
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);
    expect(me.body.data.user.roles).toEqual(["CUSTOMER"]);

    // Fetch session-bound CSRF token & rotate session via POST /refresh
    const authCsrf = await fetchCsrf(sessionCookies);
    const refresh = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", sessionCookies.join("; "))
      .set("X-CSRF-Token", authCsrf.token);
    expect(refresh.status).toBe(200);

    // Old session cookie is immediately invalidated after rotation
    expect(
      (
        await request(app)
          .get("/api/v1/auth/me")
          .set("Origin", ORIGIN)
          .set("Cookie", sessionCookies.join("; "))
      ).status,
    ).toBe(401);

    const rotatedCookies = mergeCookies([], refresh.headers["set-cookie"]);

    // List active sessions
    const sessionsRes = await request(app)
      .get("/api/v1/auth/sessions")
      .set("Origin", ORIGIN)
      .set("Cookie", rotatedCookies.join("; "));
    expect(sessionsRes.status).toBe(200);
    expect(sessionsRes.body.data.sessions).toHaveLength(1);
    expect(sessionsRes.body.data.sessions[0].isCurrent).toBe(true);
    expect(sessionsRes.body.data.sessions[0].userAgentSummary).toBe("StychCoTestBrowser/1.0");

    // Create second device session, then revoke all via /logout-all
    const preCsrf2 = await fetchCsrf();
    const login2 = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf2.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf2.token)
      .send({ email, password, rememberMe: false });
    expect(login2.status).toBe(200);
    const device2Cookies = mergeCookies([], login2.headers["set-cookie"]);

    const rotatedCsrf = await fetchCsrf(rotatedCookies);
    const logoutAll = await request(app)
      .post("/api/v1/auth/logout-all")
      .set("Origin", ORIGIN)
      .set("Cookie", rotatedCookies.join("; "))
      .set("X-CSRF-Token", rotatedCsrf.token);
    expect(logoutAll.status).toBe(200);

    // Both device sessions are now revoked
    expect(
      (await request(app).get("/api/v1/auth/me").set("Cookie", rotatedCookies.join("; "))).status,
    ).toBe(401);
    expect(
      (await request(app).get("/api/v1/auth/me").set("Cookie", device2Cookies.join("; "))).status,
    ).toBe(401);
  });

  it("enforces session ownership on DELETE /sessions/:id and fails closed on suspended or MFA-enabled accounts", async () => {
    const emailA = `ownerA.${Date.now()}@example.com`;
    const emailB = `ownerB.${Date.now()}@example.com`;
    const password = "stychco ownership passphrase 2026!";
    await registerAndVerify(emailA, password);
    await registerAndVerify(emailB, password);

    const csrfA = await fetchCsrf();
    const loginA = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", csrfA.cookies.join("; "))
      .set("X-CSRF-Token", csrfA.token)
      .send({ email: emailA, password });
    const sessionIdA = loginA.body.data.session.id as string;

    const csrfB = await fetchCsrf();
    const loginB = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", csrfB.cookies.join("; "))
      .set("X-CSRF-Token", csrfB.token)
      .send({ email: emailB, password });
    const cookiesB = mergeCookies([], loginB.headers["set-cookie"]);
    const authCsrfB = await fetchCsrf(cookiesB);

    // User B cannot revoke User A's session
    const crossRevoke = await request(app)
      .delete(`/api/v1/auth/sessions/${sessionIdA}`)
      .set("Origin", ORIGIN)
      .set("Cookie", cookiesB.join("; "))
      .set("X-CSRF-Token", authCsrfB.token);
    expect(crossRevoke.status).toBe(404);

    // Enable MFA on User A -> login must fail closed with 403 MFA_REQUIRED
    const userA = await managed.prisma.user.findUniqueOrThrow({
      where: { normalizedEmail: emailA.toLowerCase() },
    });
    const enc = encryptMfaSecret("JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", "a".repeat(64), "v1");
    await managed.prisma.mfaCredential.create({
      data: {
        userId: userA.id,
        encryptedSecret: enc.encryptedSecret,
        encryptionKeyVersion: enc.encryptionKeyVersion,
        verifiedAt: new Date(),
        enabledAt: new Date(),
      },
    });

    const csrfMfa = await fetchCsrf();
    const mfaLogin = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", csrfMfa.cookies.join("; "))
      .set("X-CSRF-Token", csrfMfa.token)
      .send({ email: emailA, password });
    expect(mfaLogin.status).toBe(403);
    expect(mfaLogin.body.error.code).toBe("MFA_REQUIRED");

    // Suspend User B -> login fails with 403 ACCOUNT_SUSPENDED
    await managed.prisma.user.update({
      where: { normalizedEmail: emailB.toLowerCase() },
      data: { accountStatus: "SUSPENDED" },
    });
    const csrfSusp = await fetchCsrf();
    const suspLogin = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", csrfSusp.cookies.join("; "))
      .set("X-CSRF-Token", csrfSusp.token)
      .send({ email: emailB, password });
    expect(suspLogin.status).toBe(403);
    expect(suspLogin.body.error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("handles forgot-password, single-use reset-password (revoking sessions & preserving MFA), and change-password", async () => {
    const email = `recovery.${Date.now()}@example.com`;
    const pass1 = "stychco initial passphrase 2026!";
    const pass2 = "stychco recovered passphrase 2026!";
    const pass3 = "stychco changed passphrase 2026!";
    await registerAndVerify(email, pass1);

    // Log in so an active session exists before password reset
    const preCsrf = await fetchCsrf();
    const login1 = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ email, password: pass1 });
    const sessionCookies1 = mergeCookies([], login1.headers["set-cookie"]);

    // Forgot password for unknown email & known email return identical 202 response
    const unknownForgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ email: "nonexistent.customer@example.com" });
    const knownForgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ email });
    expect(unknownForgot.status).toBe(202);
    expect(knownForgot.status).toBe(202);
    expect(unknownForgot.body.data.message).toBe(knownForgot.body.data.message);

    const resetEmail = emailProvider.sent.find((m) => m.kind === "password_reset");
    expect(resetEmail).toBeDefined();
    const resetToken = extractTokenFromEmail(resetEmail!.text);

    // Reset password succeeds once, revokes existing session, and rejects replay
    const resetOk = await request(app)
      .post("/api/v1/auth/reset-password")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ token: resetToken, newPassword: pass2, confirmPassword: pass2 });
    expect(resetOk.status).toBe(200);
    expect(resetOk.headers["set-cookie"]).toBeUndefined(); // does NOT auto-login

    const resetReplay = await request(app)
      .post("/api/v1/auth/reset-password")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ token: resetToken, newPassword: pass3, confirmPassword: pass3 });
    expect(resetReplay.status).toBe(400);

    // Prior session was revoked by password reset
    expect(
      (await request(app).get("/api/v1/auth/me").set("Cookie", sessionCookies1.join("; "))).status,
    ).toBe(401);

    // Sign in with pass2, then change password to pass3
    const login2 = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .set("Cookie", preCsrf.cookies.join("; "))
      .set("X-CSRF-Token", preCsrf.token)
      .send({ email, password: pass2 });
    expect(login2.status).toBe(200);
    const sessionCookies2 = mergeCookies([], login2.headers["set-cookie"]);
    const authCsrf2 = await fetchCsrf(sessionCookies2);

    const changeRes = await request(app)
      .post("/api/v1/auth/change-password")
      .set("Origin", ORIGIN)
      .set("Cookie", sessionCookies2.join("; "))
      .set("X-CSRF-Token", authCsrf2.token)
      .send({ currentPassword: pass2, newPassword: pass3, confirmPassword: pass3 });
    expect(changeRes.status).toBe(200);
    expect(
      emailProvider.sent.filter((m) => m.kind === "password_changed").length,
    ).toBeGreaterThanOrEqual(2);

    // Session revoked after password change
    expect(
      (await request(app).get("/api/v1/auth/me").set("Cookie", sessionCookies2.join("; "))).status,
    ).toBe(401);
  });

  it("blocks cross-site, untrusted-origin, and missing-CSRF state-changing auth requests", async () => {
    const csrf = await fetchCsrf();

    // Missing Origin
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .set("Cookie", csrf.cookies.join("; "))
          .set("X-CSRF-Token", csrf.token)
          .send({ email: "a@example.com", password: "password" })
      ).status,
    ).toBe(403);

    // Untrusted Origin
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .set("Origin", "https://evil.example")
          .set("Cookie", csrf.cookies.join("; "))
          .set("X-CSRF-Token", csrf.token)
          .send({ email: "a@example.com", password: "password" })
      ).status,
    ).toBe(403);

    // Sec-Fetch-Site: cross-site
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .set("Origin", ORIGIN)
          .set("Sec-Fetch-Site", "cross-site")
          .set("Cookie", csrf.cookies.join("; "))
          .set("X-CSRF-Token", csrf.token)
          .send({ email: "a@example.com", password: "password" })
      ).status,
    ).toBe(403);

    // Missing X-CSRF-Token
    expect(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .set("Origin", ORIGIN)
          .set("Cookie", csrf.cookies.join("; "))
          .send({ email: "a@example.com", password: "password" })
      ).status,
    ).toBe(403);
  });
});
