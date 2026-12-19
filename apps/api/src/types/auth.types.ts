import type { AccountStatus, AuthenticationLevel, SessionContext } from "@stychco/shared";

export interface SessionPolicyConfig {
  customerIdleMs: number;
  customerAbsoluteMs: number;
  customerRememberAbsoluteMs: number;
  adminIdleMs: number;
  adminAbsoluteMs: number;
  lastSeenTouchThresholdMs: number;
}

export const DEFAULT_SESSION_POLICY: SessionPolicyConfig = {
  customerIdleMs: 24 * 60 * 60 * 1000, // 24 hours
  customerAbsoluteMs: 7 * 24 * 60 * 60 * 1000, // 7 days
  customerRememberAbsoluteMs: 30 * 24 * 60 * 60 * 1000, // 30 days max
  adminIdleMs: 30 * 60 * 1000, // 30 minutes
  adminAbsoluteMs: 8 * 60 * 60 * 1000, // 8 hours
  lastSeenTouchThresholdMs: 5 * 60 * 1000, // Throttle DB writes to every 5 min
};

export interface AuthenticatedContext {
  userId: string;
  email: string;
  accountStatus: AccountStatus;
  emailVerifiedAt: Date | null;
  sessionId: string;
  sessionTokenHash: string;
  sessionContext: SessionContext;
  authenticationLevel: AuthenticationLevel;
  mfaVerifiedAt: Date | null;
  roles: string[];
  permissions: string[];
}
