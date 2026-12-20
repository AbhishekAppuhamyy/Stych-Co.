import {
  AUTH_ERROR_CODES,
  normalizeEmail,
  toPublicSessionDto,
  toPublicSessionListItemDto,
  toPublicUserDto,
  type ChangePasswordRequest,
  type LoginRequest,
  type PasswordResetConfirm,
  type PublicSessionDto,
  type PublicSessionListItemDto,
  type PublicUserDto,
  type RegisterRequest,
} from "@stychco/shared";
import type { PrismaClient } from "../generated/prisma/client.js";
import { AppError, ForbiddenError, NotFoundError, UnauthorizedError } from "../errors/AppError.js";
import type { AuthorizationRepository } from "../repositories/authorization.repository.js";
import type { SessionRepository } from "../repositories/session.repository.js";
import type { UserRepository } from "../repositories/user.repository.js";
import type { VerificationRepository } from "../repositories/verification.repository.js";
import { hashPassword, needsPasswordRehash, verifyPassword } from "../security/password.js";
import { generateOpaqueToken, hashToken } from "../security/tokens.js";
import type { AuthenticatedContext } from "../types/auth.types.js";
import type { AuditService } from "./audit.service.js";
import type { EmailService } from "./email/email.service.js";
import type { SessionService } from "./session.service.js";

export interface AuthRequestMeta {
  requestId?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
}

export interface AuthServicePolicy {
  emailVerificationTtlMs: number;
  passwordResetTtlMs: number;
  resendCooldownMs: number;
  forgotPasswordCooldownMs: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMs: number;
  recentAuthWindowMs: number;
}

export const DEFAULT_AUTH_SERVICE_POLICY: AuthServicePolicy = {
  emailVerificationTtlMs: 24 * 60 * 60 * 1000,
  passwordResetTtlMs: 30 * 60 * 1000,
  resendCooldownMs: 60 * 1000,
  forgotPasswordCooldownMs: 60 * 1000,
  maxFailedLoginAttempts: 5,
  lockoutDurationMs: 15 * 60 * 1000,
  recentAuthWindowMs: 24 * 60 * 60 * 1000,
};

let cachedDummyHashPromise: Promise<string> | undefined;
function getDummyPasswordHash(): Promise<string> {
  if (!cachedDummyHashPromise) {
    cachedDummyHashPromise = hashPassword("stychco-dummy-timing-equalization-sentinel-2026");
  }
  return cachedDummyHashPromise;
}

export function sanitizeUserAgentSummary(rawUserAgent: string | undefined | null): string | null {
  if (!rawUserAgent) {
    return null;
  }
  const cleaned = rawUserAgent
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : null;
}

function isPrismaUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export interface LoginResult {
  user: PublicUserDto;
  session: PublicSessionDto;
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshResult {
  session: PublicSessionDto;
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
}

export class AuthService {
  private readonly policy: AuthServicePolicy;

  constructor(
    private readonly deps: {
      prisma: PrismaClient;
      userRepository: UserRepository;
      sessionRepository: SessionRepository;
      verificationRepository: VerificationRepository;
      authorizationRepository: AuthorizationRepository;
      sessionService: SessionService;
      auditService: AuditService;
      emailService: EmailService;
    },
    policyOverrides?: Partial<AuthServicePolicy>,
  ) {
    this.policy = { ...DEFAULT_AUTH_SERVICE_POLICY, ...policyOverrides };
  }

  /**
   * Registers a new customer account with PENDING_VERIFICATION status, assigns
   * only the CUSTOMER role, issues a single-use email verification token, and
   * returns a generic response to resist account enumeration.
   */
  async registerCustomer(
    input: RegisterRequest,
    meta: AuthRequestMeta,
  ): Promise<{ message: string }> {
    const genericResponse = {
      message:
        "If this email address is eligible, a verification link has been sent to your inbox.",
    };

    const normalized = normalizeEmail(input.email);
    const existing = await this.deps.userRepository.findForAuthByEmail(normalized);

    if (existing) {
      // Perform equivalent Argon2id hashing work to minimize timing side-channels.
      await hashPassword(input.password);
      await this.deps.auditService.recordEvent({
        eventType: "REGISTRATION",
        targetUserId: existing.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "duplicate_email_suppressed" },
      });
      return genericResponse;
    }

    const passwordHash = await hashPassword(input.password);
    const rawVerifyToken = generateOpaqueToken();
    const verifyTokenHash = hashToken("email_verification", rawVerifyToken);
    const verifyExpiresAt = new Date(Date.now() + this.policy.emailVerificationTtlMs);

    let createdUserId: string;
    try {
      const customerRole = await this.deps.authorizationRepository.findRoleByCode("CUSTOMER");
      if (!customerRole) {
        throw new Error("System CUSTOMER role is not seeded");
      }

      const created = await this.deps.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email.trim(),
            normalizedEmail: normalized,
            passwordHash,
            accountStatus: "PENDING_VERIFICATION",
          },
          select: { id: true, email: true },
        });

        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: customerRole.id,
          },
        });

        await tx.emailVerificationToken.create({
          data: {
            userId: user.id,
            tokenHash: verifyTokenHash,
            expiresAt: verifyExpiresAt,
          },
        });

        return user;
      });
      createdUserId = created.id;
    } catch (error) {
      // Concurrent duplicate registration race condition -> return generic response safely
      if (isPrismaUniqueError(error)) {
        return genericResponse;
      }
      throw error;
    }

    await this.deps.auditService.recordEvent({
      eventType: "REGISTRATION",
      actorUserId: createdUserId,
      targetUserId: createdUserId,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { role: "CUSTOMER", status: "PENDING_VERIFICATION" },
    });

    await this.deps.emailService.sendEmailVerification(input.email.trim(), rawVerifyToken);
    return genericResponse;
  }

  /**
   * Atomically consumes a single-use email verification token and activates
   * ONLY eligible PENDING_VERIFICATION accounts. Never reactivates suspended
   * or disabled accounts.
   */
  async verifyEmail(rawToken: string, meta: AuthRequestMeta): Promise<{ message: string }> {
    const tokenHash = hashToken("email_verification", rawToken);
    const consumed =
      await this.deps.verificationRepository.consumeEmailVerificationToken(tokenHash);

    if (!consumed.consumed || !consumed.userId) {
      await this.deps.auditService.recordEvent({
        eventType: "EMAIL_VERIFICATION",
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "rejected_invalid_or_expired" },
      });
      throw new AppError({
        statusCode: 400,
        code: AUTH_ERROR_CODES.TOKEN_INVALID_OR_EXPIRED,
        message: "Verification link is invalid or has expired",
      });
    }

    const user = await this.deps.userRepository.findSafeById(consumed.userId);
    if (!user || user.deletedAt !== null) {
      throw new AppError({
        statusCode: 400,
        code: AUTH_ERROR_CODES.TOKEN_INVALID_OR_EXPIRED,
        message: "Verification link is invalid or has expired",
      });
    }

    if (user.accountStatus === "SUSPENDED" || user.accountStatus === "DISABLED") {
      await this.deps.auditService.recordEvent({
        eventType: "EMAIL_VERIFICATION",
        actorUserId: user.id,
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "blocked_account_status", status: user.accountStatus },
      });
      throw new ForbiddenError("Account is not eligible for email verification");
    }

    if (user.accountStatus === "PENDING_VERIFICATION") {
      await this.deps.userRepository.markEmailVerified(user.id);
    }

    await this.deps.verificationRepository.invalidateAllEmailVerificationTokens(user.id);

    await this.deps.auditService.recordEvent({
      eventType: "EMAIL_VERIFICATION",
      actorUserId: user.id,
      targetUserId: user.id,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { outcome: "verified" },
    });

    return { message: "Email address verified successfully. You may now sign in." };
  }

  /**
   * Resends a verification email for eligible PENDING_VERIFICATION accounts
   * subject to a per-account cooldown, returning a generic anti-enumeration response.
   */
  async resendVerification(email: string, meta: AuthRequestMeta): Promise<{ message: string }> {
    const genericResponse = {
      message:
        "If an unverified account matches this email address, a new verification link has been sent.",
    };

    const user = await this.deps.userRepository.findForAuthByEmail(email);
    if (!user || user.deletedAt !== null || user.accountStatus !== "PENDING_VERIFICATION") {
      return genericResponse;
    }

    const latest = await this.deps.verificationRepository.findLatestEmailVerificationToken(user.id);
    if (latest && Date.now() - latest.createdAt.getTime() < this.policy.resendCooldownMs) {
      await this.deps.auditService.recordEvent({
        eventType: "EMAIL_VERIFICATION",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "resend_cooldown_active" },
      });
      return genericResponse;
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken("email_verification", rawToken);
    const expiresAt = new Date(Date.now() + this.policy.emailVerificationTtlMs);

    await this.deps.verificationRepository.issueEmailVerificationToken(
      user.id,
      tokenHash,
      expiresAt,
    );
    await this.deps.emailService.sendEmailVerification(user.email, rawToken);

    await this.deps.auditService.recordEvent({
      eventType: "EMAIL_VERIFICATION",
      targetUserId: user.id,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { outcome: "verification_resent" },
    });

    return genericResponse;
  }

  /**
   * Authenticates a customer in the CUSTOMER session context.
   * Performs equivalent Argon2id work for unknown emails, enforces temporary
   * throttling, rejects non-ACTIVE accounts only after password verification,
   * fails closed if MFA is enabled, and mints a fresh opaque session.
   */
  async loginCustomer(
    input: LoginRequest,
    meta: AuthRequestMeta,
    priorSessionToken?: string,
  ): Promise<LoginResult> {
    const user = await this.deps.userRepository.findForAuthByEmail(input.email);

    if (!user || user.deletedAt !== null) {
      const dummyHash = await getDummyPasswordHash();
      await verifyPassword(dummyHash, input.password);
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "invalid_credentials" },
      });
      throw new AppError({
        statusCode: 401,
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: "Invalid email or password",
      });
    }

    // Enforce temporary lockout before checking credentials
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "account_temporarily_locked" },
      });
      throw new AppError({
        statusCode: 429,
        code: AUTH_ERROR_CODES.ACCOUNT_LOCKED,
        message: "Too many failed login attempts. Please try again later.",
      });
    }

    const passwordMatches = await verifyPassword(user.passwordHash, input.password);
    if (!passwordMatches) {
      await this.deps.userRepository.recordFailedLogin(
        user.id,
        this.policy.maxFailedLoginAttempts,
        this.policy.lockoutDurationMs,
      );
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "invalid_password" },
      });
      throw new AppError({
        statusCode: 401,
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: "Invalid email or password",
      });
    }

    // Account status checks happen ONLY after verifying password to prevent status enumeration
    if (user.accountStatus === "PENDING_VERIFICATION") {
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "email_not_verified" },
      });
      throw new AppError({
        statusCode: 403,
        code: AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED,
        message: "Please verify your email address before signing in",
      });
    }

    if (user.accountStatus === "SUSPENDED" || user.accountStatus === "DISABLED") {
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "account_restricted", status: user.accountStatus },
      });
      throw new AppError({
        statusCode: 403,
        code:
          user.accountStatus === "SUSPENDED"
            ? AUTH_ERROR_CODES.ACCOUNT_SUSPENDED
            : AUTH_ERROR_CODES.ACCOUNT_DISABLED,
        message: "This account is not permitted to sign in",
      });
    }

    // Fail closed if MFA is enabled on this account until MFA challenge verification is completed
    const mfaCredential = await this.deps.verificationRepository.findMfaCredentialByUserId(user.id);
    if (mfaCredential && mfaCredential.enabledAt && !mfaCredential.disabledAt) {
      await this.deps.auditService.recordEvent({
        eventType: "LOGIN_FAILURE",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { reason: "mfa_challenge_required" },
      });
      throw new AppError({
        statusCode: 403,
        code: AUTH_ERROR_CODES.MFA_REQUIRED,
        message: "Multi-factor authentication verification is required",
      });
    }

    // Transparent Argon2id rehash upgrade if policy parameters were strengthened
    if (needsPasswordRehash(user.passwordHash)) {
      const upgradedHash = await hashPassword(input.password);
      await this.deps.userRepository.updatePasswordHash(user.id, upgradedHash);
    }

    // Prevent session fixation: revoke any prior customer session presented on login
    if (priorSessionToken && priorSessionToken.length >= 16) {
      const priorHash = hashToken("session", priorSessionToken);
      const priorSession = await this.deps.sessionRepository.findByTokenHashWithIdentity(priorHash);
      if (priorSession && priorSession.revokedAt === null) {
        await this.deps.sessionService.revokeSession(priorSession.id, "login_rotated");
      }
    }

    const updatedUser = await this.deps.userRepository.recordSuccessfulLogin(user.id);
    const access = await this.deps.authorizationRepository.getUserAccessProfile(user.id);

    const issued = await this.deps.sessionService.createSession({
      userId: user.id,
      sessionContext: "CUSTOMER",
      authenticationLevel: "PASSWORD",
      rememberMe: Boolean(input.rememberMe),
      userAgentSummary: sanitizeUserAgentSummary(meta.userAgent),
    });

    await this.deps.auditService.recordEvent({
      eventType: "LOGIN_SUCCESS",
      actorUserId: user.id,
      targetUserId: user.id,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: {
        context: "CUSTOMER",
        rememberMe: Boolean(input.rememberMe),
        sessionId: issued.sessionId,
      },
    });

    const now = new Date();
    return {
      user: toPublicUserDto({
        ...updatedUser,
        roles: access.roles,
        permissions: access.permissions,
      }),
      session: toPublicSessionDto({
        id: issued.sessionId,
        context: issued.sessionContext,
        authenticationLevel: issued.authenticationLevel,
        mfaVerifiedAt: null,
        createdAt: now,
        lastSeenAt: now,
        expiresAt: issued.expiresAt,
      }),
      rawToken: issued.rawToken,
      tokenHash: issued.tokenHash,
      expiresAt: issued.expiresAt,
    };
  }

  async getCurrentUser(
    auth: AuthenticatedContext,
  ): Promise<{ user: PublicUserDto; session: PublicSessionDto }> {
    const [user, session] = await Promise.all([
      this.deps.userRepository.findSafeById(auth.userId),
      this.deps.sessionRepository.findByIdForUser(auth.sessionId, auth.userId),
    ]);

    if (!user || !session || session.revokedAt !== null) {
      throw new UnauthorizedError("Invalid or expired session");
    }

    return {
      user: toPublicUserDto({
        ...user,
        roles: auth.roles,
        permissions: auth.permissions,
      }),
      session: toPublicSessionDto(session),
    };
  }

  async logout(auth: AuthenticatedContext | undefined, meta: AuthRequestMeta): Promise<void> {
    if (!auth) {
      return;
    }

    await this.deps.sessionService.revokeSession(auth.sessionId, "user_logout");
    await this.deps.auditService.recordEvent({
      eventType: "LOGOUT",
      actorUserId: auth.userId,
      targetUserId: auth.userId,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { sessionId: auth.sessionId },
    });
  }

  async logoutAll(
    auth: AuthenticatedContext,
    meta: AuthRequestMeta,
  ): Promise<{ revokedCount: number }> {
    const currentSession = await this.deps.sessionRepository.findByIdForUser(
      auth.sessionId,
      auth.userId,
    );
    if (!currentSession || currentSession.revokedAt !== null) {
      throw new UnauthorizedError("Invalid or expired session");
    }

    if (Date.now() - currentSession.createdAt.getTime() > this.policy.recentAuthWindowMs) {
      throw new AppError({
        statusCode: 403,
        code: AUTH_ERROR_CODES.REAUTHENTICATION_REQUIRED,
        message: "Please sign in again before performing this sensitive action",
      });
    }

    const revokedCount = await this.deps.sessionService.revokeAllUserSessions(
      auth.userId,
      "user_logout_all",
    );

    await this.deps.auditService.recordEvent({
      eventType: "SESSIONS_REVOKED_ALL",
      actorUserId: auth.userId,
      targetUserId: auth.userId,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { revokedCount },
    });

    return { revokedCount };
  }

  async listActiveSessions(auth: AuthenticatedContext): Promise<PublicSessionListItemDto[]> {
    const sessions = await this.deps.sessionRepository.findActiveByUserId(auth.userId);
    return sessions.map((s) => toPublicSessionListItemDto(s, auth.sessionId));
  }

  async revokeSessionById(
    auth: AuthenticatedContext,
    targetSessionId: string,
    meta: AuthRequestMeta,
  ): Promise<{ revokedCurrent: boolean }> {
    const target = await this.deps.sessionRepository.findByIdForUser(targetSessionId, auth.userId);
    if (!target) {
      throw new NotFoundError("Session not found");
    }

    if (target.revokedAt === null) {
      await this.deps.sessionService.revokeSession(target.id, "user_session_revoked");
      await this.deps.auditService.recordEvent({
        eventType: "SESSION_REVOKED",
        actorUserId: auth.userId,
        targetUserId: auth.userId,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { targetSessionId: target.id, revokedCurrent: target.id === auth.sessionId },
      });
    }

    return { revokedCurrent: target.id === auth.sessionId };
  }

  async refreshSession(auth: AuthenticatedContext, meta: AuthRequestMeta): Promise<RefreshResult> {
    const current = await this.deps.sessionRepository.findByIdForUser(auth.sessionId, auth.userId);
    if (!current || current.revokedAt !== null) {
      throw new UnauthorizedError("Invalid or expired session");
    }

    const now = new Date();
    if (
      current.expiresAt.getTime() <= now.getTime() ||
      current.absoluteExpiresAt.getTime() <= now.getTime()
    ) {
      throw new UnauthorizedError("Session has expired");
    }

    const rotated = await this.deps.sessionService.rotateSession(
      current.id,
      current.context,
      current.absoluteExpiresAt,
      { now },
    );

    await this.deps.auditService.recordEvent({
      eventType: "LOGIN_SUCCESS",
      actorUserId: auth.userId,
      targetUserId: auth.userId,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { action: "session_refreshed", sessionId: rotated.sessionId },
    });

    return {
      session: toPublicSessionDto({
        id: rotated.sessionId,
        context: current.context,
        authenticationLevel: current.authenticationLevel,
        mfaVerifiedAt: current.mfaVerifiedAt,
        createdAt: current.createdAt,
        lastSeenAt: now,
        expiresAt: rotated.expiresAt,
      }),
      rawToken: rotated.rawToken,
      tokenHash: rotated.tokenHash,
      expiresAt: rotated.expiresAt,
    };
  }

  async forgotPassword(email: string, meta: AuthRequestMeta): Promise<{ message: string }> {
    const genericResponse = {
      message:
        "If an eligible account matches this email address, password reset instructions have been sent.",
    };

    const user = await this.deps.userRepository.findForAuthByEmail(email);
    if (!user || user.deletedAt !== null || user.accountStatus !== "ACTIVE") {
      return genericResponse;
    }

    const latest = await this.deps.verificationRepository.findLatestPasswordResetToken(user.id);
    if (latest && Date.now() - latest.createdAt.getTime() < this.policy.forgotPasswordCooldownMs) {
      await this.deps.auditService.recordEvent({
        eventType: "PASSWORD_RESET_REQUESTED",
        targetUserId: user.id,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "cooldown_active" },
      });
      return genericResponse;
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken("password_reset", rawToken);
    const expiresAt = new Date(Date.now() + this.policy.passwordResetTtlMs);

    await this.deps.verificationRepository.issuePasswordResetToken(user.id, tokenHash, expiresAt);
    await this.deps.emailService.sendPasswordReset(user.email, rawToken);

    await this.deps.auditService.recordEvent({
      eventType: "PASSWORD_RESET_REQUESTED",
      targetUserId: user.id,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { outcome: "reset_issued" },
    });

    return genericResponse;
  }

  /**
   * Atomically consumes a single-use password reset token, updates the Argon2id
   * password hash, invalidates all remaining reset tokens, revokes all active
   * sessions, preserves MFA and account status restrictions, and never auto-logs in.
   */
  async resetPassword(
    input: PasswordResetConfirm,
    meta: AuthRequestMeta,
  ): Promise<{ message: string }> {
    const tokenHash = hashToken("password_reset", input.token);
    const consumed = await this.deps.verificationRepository.consumePasswordResetToken(tokenHash);

    if (!consumed.consumed || !consumed.userId) {
      await this.deps.auditService.recordEvent({
        eventType: "PASSWORD_RESET_COMPLETED",
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "rejected_invalid_or_expired" },
      });
      throw new AppError({
        statusCode: 400,
        code: AUTH_ERROR_CODES.TOKEN_INVALID_OR_EXPIRED,
        message: "Password reset link is invalid or has expired",
      });
    }

    const user = await this.deps.userRepository.findSafeById(consumed.userId);
    if (!user || user.deletedAt !== null || user.accountStatus !== "ACTIVE") {
      throw new ForbiddenError("Account is not eligible for password reset");
    }

    const newHash = await hashPassword(input.newPassword);
    const now = new Date();

    await this.deps.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newHash,
          passwordChangedAt: now,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });

      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, consumedAt: null },
        data: { consumedAt: now },
      });

      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now, revokedReason: "password_reset" },
      });
    });

    await this.deps.auditService.recordEvent({
      eventType: "PASSWORD_RESET_COMPLETED",
      actorUserId: user.id,
      targetUserId: user.id,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { outcome: "completed_sessions_revoked" },
    });

    await this.deps.emailService.sendPasswordChangedNotification(user.email, now);

    return {
      message: "Password has been reset successfully. Please sign in with your new password.",
    };
  }

  async changePassword(
    auth: AuthenticatedContext,
    input: ChangePasswordRequest,
    meta: AuthRequestMeta,
  ): Promise<{ message: string }> {
    const user = await this.deps.userRepository.findForAuthByEmail(auth.email);
    if (!user || user.id !== auth.userId || user.accountStatus !== "ACTIVE") {
      throw new UnauthorizedError("Invalid or expired session");
    }

    const currentValid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!currentValid) {
      await this.deps.auditService.recordEvent({
        eventType: "PASSWORD_CHANGED",
        actorUserId: auth.userId,
        targetUserId: auth.userId,
        requestId: meta.requestId ?? null,
        clientIp: meta.clientIp ?? null,
        metadata: { outcome: "rejected_invalid_current_password" },
      });
      throw new AppError({
        statusCode: 400,
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: "Current password is incorrect",
      });
    }

    const mfaCredential = await this.deps.verificationRepository.findMfaCredentialByUserId(
      auth.userId,
    );
    if (
      mfaCredential &&
      mfaCredential.enabledAt &&
      !mfaCredential.disabledAt &&
      auth.authenticationLevel !== "MFA"
    ) {
      throw new AppError({
        statusCode: 403,
        code: AUTH_ERROR_CODES.MFA_REQUIRED,
        message: "Multi-factor authentication verification is required",
      });
    }

    const newHash = await hashPassword(input.newPassword);
    const now = new Date();

    await this.deps.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.userId },
        data: {
          passwordHash: newHash,
          passwordChangedAt: now,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });

      await tx.passwordResetToken.updateMany({
        where: { userId: auth.userId, consumedAt: null },
        data: { consumedAt: now },
      });

      // Revoke all sessions (including current) so the user re-authenticates cleanly
      await tx.session.updateMany({
        where: { userId: auth.userId, revokedAt: null },
        data: { revokedAt: now, revokedReason: "password_changed" },
      });
    });

    await this.deps.auditService.recordEvent({
      eventType: "PASSWORD_CHANGED",
      actorUserId: auth.userId,
      targetUserId: auth.userId,
      requestId: meta.requestId ?? null,
      clientIp: meta.clientIp ?? null,
      metadata: { outcome: "completed_sessions_revoked" },
    });

    await this.deps.emailService.sendPasswordChangedNotification(user.email, now);

    return { message: "Password updated successfully. Please sign in again." };
  }
}
