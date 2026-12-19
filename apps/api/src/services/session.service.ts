import type { AuthenticationLevel, SessionContext } from "@stychco/shared";
import type { SessionRepository } from "../repositories/session.repository.js";
import { generateOpaqueToken, hashToken } from "../security/tokens.js";
import {
  DEFAULT_SESSION_POLICY,
  type AuthenticatedContext,
  type SessionPolicyConfig,
} from "../types/auth.types.js";

export interface IssueSessionInput {
  userId: string;
  sessionContext: SessionContext;
  authenticationLevel?: AuthenticationLevel;
  rememberMe?: boolean;
  mfaVerifiedAt?: Date | null;
  userAgentSummary?: string | null;
  now?: Date;
}

export interface IssuedSession {
  sessionId: string;
  rawToken: string;
  tokenHash: string;
  sessionContext: SessionContext;
  authenticationLevel: AuthenticationLevel;
  expiresAt: Date;
  absoluteExpiresAt: Date;
}

export interface RotatedSession {
  sessionId: string;
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
  absoluteExpiresAt: Date;
}

export class SessionService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly policy: SessionPolicyConfig = DEFAULT_SESSION_POLICY,
  ) {}

  async createSession(input: IssueSessionInput): Promise<IssuedSession> {
    const now = input.now ?? new Date();
    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken("session", rawToken);

    const idleMs =
      input.sessionContext === "ADMIN" ? this.policy.adminIdleMs : this.policy.customerIdleMs;
    const absoluteMs =
      input.sessionContext === "ADMIN"
        ? this.policy.adminAbsoluteMs
        : input.rememberMe
          ? this.policy.customerRememberAbsoluteMs
          : this.policy.customerAbsoluteMs;

    const absoluteExpiresAt = new Date(now.getTime() + absoluteMs);
    const expiresAt = new Date(Math.min(now.getTime() + idleMs, absoluteExpiresAt.getTime()));
    const authenticationLevel = input.authenticationLevel ?? "PASSWORD";

    const created = await this.sessionRepository.create({
      userId: input.userId,
      tokenHash,
      context: input.sessionContext,
      authenticationLevel,
      expiresAt,
      absoluteExpiresAt,
      mfaVerifiedAt: input.mfaVerifiedAt ?? null,
      userAgentSummary: input.userAgentSummary ?? null,
    });

    return {
      sessionId: created.id,
      rawToken,
      tokenHash,
      sessionContext: created.context,
      authenticationLevel: created.authenticationLevel,
      expiresAt: created.expiresAt,
      absoluteExpiresAt: created.absoluteExpiresAt,
    };
  }

  async validateSession(
    rawToken: string,
    expectedContext: SessionContext,
    now: Date = new Date(),
  ): Promise<AuthenticatedContext | null> {
    if (!rawToken || rawToken.length < 16) {
      return null;
    }

    const tokenHash = hashToken("session", rawToken);
    const session = await this.sessionRepository.findByTokenHashWithIdentity(tokenHash);

    if (!session) {
      return null;
    }

    if (session.context !== expectedContext) {
      return null;
    }

    if (session.revokedAt !== null) {
      return null;
    }

    if (session.expiresAt.getTime() <= now.getTime()) {
      return null;
    }

    if (session.absoluteExpiresAt.getTime() <= now.getTime()) {
      return null;
    }

    if (session.user.deletedAt !== null || session.user.accountStatus !== "ACTIVE") {
      return null;
    }

    const roleSet = new Set<string>();
    const permissionSet = new Set<string>();
    for (const assignment of session.user.userRoles) {
      roleSet.add(assignment.role.code);
      for (const rp of assignment.role.rolePermissions) {
        permissionSet.add(rp.permission.code);
      }
    }

    const roles = Array.from(roleSet).sort();
    const permissions = Array.from(permissionSet).sort();

    // Prevent customer-only identities from ever authenticating under an ADMIN session context.
    if (expectedContext === "ADMIN") {
      const hasPrivilegedRole = roles.some((role) => role !== "CUSTOMER");
      if (!hasPrivilegedRole) {
        return null;
      }
    }

    // Throttle sliding-window lastSeenAt updates to avoid DB write amplification.
    const elapsedSinceTouch = now.getTime() - session.lastSeenAt.getTime();
    if (elapsedSinceTouch >= this.policy.lastSeenTouchThresholdMs) {
      const idleMs =
        session.context === "ADMIN" ? this.policy.adminIdleMs : this.policy.customerIdleMs;
      const nextExpiresAt = new Date(
        Math.min(now.getTime() + idleMs, session.absoluteExpiresAt.getTime()),
      );
      await this.sessionRepository.touchLastSeen(session.id, now, nextExpiresAt);
    }

    return {
      userId: session.user.id,
      email: session.user.email,
      accountStatus: session.user.accountStatus,
      emailVerifiedAt: session.user.emailVerifiedAt,
      sessionId: session.id,
      sessionTokenHash: session.tokenHash,
      sessionContext: session.context,
      authenticationLevel: session.authenticationLevel,
      mfaVerifiedAt: session.mfaVerifiedAt,
      roles,
      permissions,
    };
  }

  async rotateSession(
    sessionId: string,
    sessionContext: SessionContext,
    absoluteExpiresAt: Date,
    options?: {
      mfaVerifiedAt?: Date | null;
      authenticationLevel?: AuthenticationLevel;
      now?: Date;
    },
  ): Promise<RotatedSession> {
    const now = options?.now ?? new Date();
    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken("session", rawToken);
    const idleMs =
      sessionContext === "ADMIN" ? this.policy.adminIdleMs : this.policy.customerIdleMs;
    const nextExpiresAt = new Date(Math.min(now.getTime() + idleMs, absoluteExpiresAt.getTime()));

    const rotated = await this.sessionRepository.rotateTokenHash(
      sessionId,
      tokenHash,
      nextExpiresAt,
      options?.mfaVerifiedAt,
      options?.authenticationLevel,
    );

    return {
      sessionId: rotated.id,
      rawToken,
      tokenHash,
      expiresAt: rotated.expiresAt,
      absoluteExpiresAt: rotated.absoluteExpiresAt,
    };
  }

  async revokeSession(sessionId: string, reason: string): Promise<boolean> {
    return this.sessionRepository.revokeById(sessionId, reason);
  }

  async revokeAllUserSessions(
    userId: string,
    reason: string,
    options?: { excludeSessionId?: string; sessionContext?: SessionContext },
  ): Promise<number> {
    return this.sessionRepository.revokeAllForUser(userId, reason, {
      ...(options?.excludeSessionId ? { excludeSessionId: options.excludeSessionId } : {}),
      ...(options?.sessionContext ? { context: options.sessionContext } : {}),
    });
  }
}
