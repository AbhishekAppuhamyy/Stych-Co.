import "dotenv/config";
import express from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runSeed } from "../../prisma/seed.js";
import { createManagedPrismaClient, type ManagedPrismaClient } from "../../src/lib/prisma.js";
import { createAuthenticateMiddleware } from "../../src/middleware/authenticate.js";
import {
  requireAdminContext,
  requireAnyPermission,
  requireAuthenticated,
  requireMfa,
  requirePermission,
  requireRole,
  requireVerifiedEmail,
} from "../../src/middleware/authorize.js";
import { createCsrfProtectionMiddleware } from "../../src/middleware/csrf.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { AuditRepository } from "../../src/repositories/audit.repository.js";
import { AuthorizationRepository } from "../../src/repositories/authorization.repository.js";
import { SessionRepository } from "../../src/repositories/session.repository.js";
import { UserRepository } from "../../src/repositories/user.repository.js";
import { VerificationRepository } from "../../src/repositories/verification.repository.js";
import { encryptMfaSecret, decryptMfaSecret } from "../../src/security/mfa-encryption.js";
import { hashPassword } from "../../src/security/password.js";
import {
  deriveSessionCsrfToken,
  generateOpaqueToken,
  generateRecoveryCodes,
  hashToken,
} from "../../src/security/tokens.js";
import { AuditService } from "../../src/services/audit.service.js";
import { SessionService } from "../../src/services/session.service.js";

const testDbUrl = process.env.TEST_DATABASE_URL;
const describeWithDb = testDbUrl ? describe : describe.skip;

describeWithDb("Part 04.1 authentication database & RBAC integration (stychco_test)", () => {
  let managed: ManagedPrismaClient;
  let userRepo: UserRepository;
  let sessionRepo: SessionRepository;
  let verificationRepo: VerificationRepository;
  let authzRepo: AuthorizationRepository;
  let auditRepo: AuditRepository;
  let sessionService: SessionService;
  let auditService: AuditService;

  const createdUserIds: string[] = [];
  const createdAuditIds: string[] = [];

  beforeAll(async () => {
    managed = createManagedPrismaClient({
      connectionString: testDbUrl!,
      poolMax: 4,
      connectionTimeoutMs: 5_000,
      statementTimeoutMs: 15_000,
    });

    await runSeed(testDbUrl!, "test");

    userRepo = new UserRepository(managed.prisma);
    sessionRepo = new SessionRepository(managed.prisma);
    verificationRepo = new VerificationRepository(managed.prisma);
    authzRepo = new AuthorizationRepository(managed.prisma);
    auditRepo = new AuditRepository(managed.prisma);
    sessionService = new SessionService(sessionRepo);
    auditService = new AuditService(auditRepo);
  });

  afterAll(async () => {
    if (createdAuditIds.length > 0) {
      await managed.prisma.authAuditEvent.deleteMany({
        where: { id: { in: createdAuditIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await managed.prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await managed.disconnect();
  });

  it("enforces unique normalized email addresses and prevents duplicate registrations", async () => {
    const hash = await hashPassword("unique email synthetic passphrase 2026!");
    const uniqueEmail = `Part041.Dup.${Date.now()}@Example.com`;

    const user = await userRepo.create({
      email: uniqueEmail,
      passwordHash: hash,
      accountStatus: "ACTIVE",
    });
    createdUserIds.push(user.id);

    expect(user.normalizedEmail).toBe(uniqueEmail.toLowerCase());
    expect("passwordHash" in user).toBe(false);

    // Same email with different casing + whitespace must fail unique constraint
    await expect(
      userRepo.create({
        email: `  ${uniqueEmail.toLowerCase()}  `,
        passwordHash: hash,
      }),
    ).rejects.toThrow();
  });

  it("manages full session lifecycle: creation, validation, rotation, revocation, context isolation, and disabled account rejection", async () => {
    const hash = await hashPassword("session lifecycle synthetic passphrase 2026!");
    const user = await userRepo.create({
      email: `session.test.${Date.now()}@example.com`,
      passwordHash: hash,
      accountStatus: "ACTIVE",
    });
    createdUserIds.push(user.id);
    await authzRepo.assignRoleByCode(user.id, "CUSTOMER");

    const issued = await sessionService.createSession({
      userId: user.id,
      sessionContext: "CUSTOMER",
    });

    // Valid customer session resolves cleanly
    const valid = await sessionService.validateSession(issued.rawToken, "CUSTOMER");
    expect(valid).not.toBeNull();
    expect(valid?.userId).toBe(user.id);
    expect(valid?.roles).toEqual(["CUSTOMER"]);

    // Customer session cannot validate under ADMIN context
    expect(await sessionService.validateSession(issued.rawToken, "ADMIN")).toBeNull();

    // Idle expiration rejects session
    const afterIdle = new Date(issued.expiresAt.getTime() + 1_000);
    expect(await sessionService.validateSession(issued.rawToken, "CUSTOMER", afterIdle)).toBeNull();

    // Rotation invalidates the old token and activates the new token
    const rotated = await sessionService.rotateSession(
      issued.sessionId,
      "CUSTOMER",
      issued.absoluteExpiresAt,
    );
    expect(await sessionService.validateSession(issued.rawToken, "CUSTOMER")).toBeNull();
    expect(await sessionService.validateSession(rotated.rawToken, "CUSTOMER")).not.toBeNull();

    // Suspending the user immediately invalidates active sessions
    await userRepo.updateAccountStatus(user.id, "SUSPENDED");
    expect(await sessionService.validateSession(rotated.rawToken, "CUSTOMER")).toBeNull();

    // Reactivating allows validation again until explicitly revoked
    await userRepo.updateAccountStatus(user.id, "ACTIVE");
    expect(await sessionService.validateSession(rotated.rawToken, "CUSTOMER")).not.toBeNull();

    const revokedCount = await sessionService.revokeAllUserSessions(user.id, "password_changed");
    expect(revokedCount).toBe(1);
    expect(await sessionService.validateSession(rotated.rawToken, "CUSTOMER")).toBeNull();
  });

  it("enforces atomic single-use email verification and password reset tokens under concurrent replay", async () => {
    const hash = await hashPassword("atomic token synthetic passphrase 2026!");
    const user = await userRepo.create({
      email: `tokens.test.${Date.now()}@example.com`,
      passwordHash: hash,
    });
    createdUserIds.push(user.id);

    // Issue token 1, then supersede with token 2
    const rawVerify1 = generateOpaqueToken();
    const rawVerify2 = generateOpaqueToken();
    const future = new Date(Date.now() + 30 * 60 * 1000);

    await verificationRepo.issueEmailVerificationToken(
      user.id,
      hashToken("email_verification", rawVerify1),
      future,
    );
    await verificationRepo.issueEmailVerificationToken(
      user.id,
      hashToken("email_verification", rawVerify2),
      future,
    );

    // Superseded token 1 must be rejected
    expect(
      (
        await verificationRepo.consumeEmailVerificationToken(
          hashToken("email_verification", rawVerify1),
        )
      ).consumed,
    ).toBe(false);

    // Concurrent replay of token 2: exactly 1 of 5 simultaneous attempts succeeds
    const verifyHash2 = hashToken("email_verification", rawVerify2);
    const concurrentVerify = await Promise.all(
      Array.from({ length: 5 }, () => verificationRepo.consumeEmailVerificationToken(verifyHash2)),
    );
    expect(concurrentVerify.filter((r) => r.consumed)).toHaveLength(1);

    // Password reset token concurrent replay protection
    const rawReset = generateOpaqueToken();
    const resetHash = hashToken("password_reset", rawReset);
    await verificationRepo.issuePasswordResetToken(user.id, resetHash, future);

    const concurrentReset = await Promise.all(
      Array.from({ length: 5 }, () => verificationRepo.consumePasswordResetToken(resetHash)),
    );
    expect(concurrentReset.filter((r) => r.consumed)).toHaveLength(1);
  });

  it("stores encrypted MFA credentials and enforces atomic single-use recovery codes", async () => {
    const hash = await hashPassword("mfa credential synthetic passphrase 2026!");
    const user = await userRepo.create({
      email: `mfa.test.${Date.now()}@example.com`,
      passwordHash: hash,
      accountStatus: "ACTIVE",
    });
    createdUserIds.push(user.id);

    const keyV1 = "a".repeat(64);
    const keyRing = { v1: keyV1 };
    const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    const encrypted = encryptMfaSecret(secret, keyV1, "v1");

    await verificationRepo.upsertPendingMfaCredential(
      user.id,
      encrypted.encryptedSecret,
      encrypted.encryptionKeyVersion,
    );
    const stored = await verificationRepo.findMfaCredentialByUserId(user.id);
    expect(stored?.encryptedSecret).not.toContain(secret);
    expect(decryptMfaSecret(stored!.encryptedSecret, keyRing)).toBe(secret);

    const codes = generateRecoveryCodes(4);
    const hashes = codes.map((c) => c.codeHash);
    const inserted = await verificationRepo.replaceMfaRecoveryCodes(user.id, hashes);
    expect(inserted).toBe(4);

    // Concurrent replay of the same recovery code: exactly 1 succeeds
    const targetHash = hashes[0]!;
    const attempts = await Promise.all(
      Array.from({ length: 4 }, () => verificationRepo.consumeMfaRecoveryCode(user.id, targetHash)),
    );
    expect(attempts.filter(Boolean)).toHaveLength(1);
  });

  it("enforces authentication, RBAC authorization, and CSRF middleware on an isolated Express app", async () => {
    const hash = await hashPassword("rbac middleware synthetic passphrase 2026!");
    const staffUser = await userRepo.create({
      email: `staff.rbac.${Date.now()}@example.com`,
      passwordHash: hash,
      accountStatus: "ACTIVE",
    });
    createdUserIds.push(staffUser.id);
    await userRepo.markEmailVerified(staffUser.id);
    await authzRepo.assignRoleByCode(staffUser.id, "ORDER_MANAGER");

    const adminSession = await sessionService.createSession({
      userId: staffUser.id,
      sessionContext: "ADMIN",
      authenticationLevel: "MFA",
      mfaVerifiedAt: new Date(),
    });

    const app = express();
    app.use(express.json());
    const authAdmin = createAuthenticateMiddleware({
      sessionService,
      context: "ADMIN",
      isProduction: false,
      mode: "required",
    });
    const csrf = createCsrfProtectionMiddleware({
      allowedOrigins: ["http://localhost:5173"],
    });

    app.get(
      "/test/orders",
      authAdmin,
      requireAuthenticated,
      requireAdminContext,
      requireVerifiedEmail,
      requireMfa,
      requireRole("ORDER_MANAGER"),
      requirePermission("orders.manage"),
      (_req, res) => {
        res.status(200).json({ ok: true });
      },
    );

    app.get("/test/staff", authAdmin, requireAnyPermission(["staff.manage"]), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    app.post(
      "/test/orders/action",
      authAdmin,
      csrf,
      requirePermission("orders.manage"),
      (_req, res) => {
        res.status(200).json({ ok: true });
      },
    );

    app.use(errorHandler);

    // Unauthenticated -> 401
    expect((await request(app).get("/test/orders")).status).toBe(401);

    // Authorized order_manager -> 200
    const cookieHeader = `stychco_admin_session=${adminSession.rawToken}`;
    expect((await request(app).get("/test/orders").set("Cookie", cookieHeader)).status).toBe(200);

    // Missing staff.manage permission -> 403
    expect((await request(app).get("/test/staff").set("Cookie", cookieHeader)).status).toBe(403);

    // CSRF checks on POST: missing origin -> 403, wrong CSRF token -> 403, valid origin + token -> 200
    expect(
      (await request(app).post("/test/orders/action").set("Cookie", cookieHeader)).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post("/test/orders/action")
          .set("Cookie", cookieHeader)
          .set("Origin", "http://localhost:5173")
          .set("X-CSRF-Token", "bad-token")
      ).status,
    ).toBe(403);

    const validCsrf = deriveSessionCsrfToken(adminSession.tokenHash);
    expect(
      (
        await request(app)
          .post("/test/orders/action")
          .set("Cookie", cookieHeader)
          .set("Origin", "http://localhost:5173")
          .set("X-CSRF-Token", validCsrf)
      ).status,
    ).toBe(200);
  });

  it("persists sanitized auth audit events and preserves them when the user is deleted", async () => {
    const hash = await hashPassword("audit event synthetic passphrase 2026!");
    const ephemeralUser = await userRepo.create({
      email: `audit.ephemeral.${Date.now()}@example.com`,
      passwordHash: hash,
      accountStatus: "ACTIVE",
    });

    const event = await auditService.recordEvent({
      eventType: "LOGIN_SUCCESS",
      actorUserId: ephemeralUser.id,
      targetUserId: ephemeralUser.id,
      requestId: "req-part041-audit-test",
      clientIp: "203.94.12.77",
      metadata: {
        context: "CUSTOMER",
        password: "must-never-be-stored",
      },
    });
    createdAuditIds.push(event.id);

    expect((event.metadata as Record<string, unknown>).ipPrefix).toBe("203.94.12.0/24");
    expect((event.metadata as Record<string, unknown>).password).toBe("[REDACTED]");

    // Delete user; audit event must remain with actor/target set to NULL
    await managed.prisma.user.delete({ where: { id: ephemeralUser.id } });
    const preserved = await managed.prisma.authAuditEvent.findUnique({ where: { id: event.id } });
    expect(preserved).not.toBeNull();
    expect(preserved?.actorUserId).toBeNull();
    expect(preserved?.targetUserId).toBeNull();
  });
});
