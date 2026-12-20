export const ACCOUNT_STATUSES = [
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
  "DISABLED",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const SESSION_CONTEXTS = ["CUSTOMER", "ADMIN"] as const;
export type SessionContext = (typeof SESSION_CONTEXTS)[number];

export const AUTHENTICATION_LEVELS = ["PASSWORD", "MFA"] as const;
export type AuthenticationLevel = (typeof AUTHENTICATION_LEVELS)[number];

export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  ACCOUNT_DISABLED: "ACCOUNT_DISABLED",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  SESSION_REVOKED: "SESSION_REVOKED",
  REAUTHENTICATION_REQUIRED: "REAUTHENTICATION_REQUIRED",
  MFA_REQUIRED: "MFA_REQUIRED",
  MFA_INVALID_CODE: "MFA_INVALID_CODE",
  TOKEN_INVALID_OR_EXPIRED: "TOKEN_INVALID_OR_EXPIRED",
  CSRF_VALIDATION_FAILED: "CSRF_VALIDATION_FAILED",
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export interface PublicUserDto {
  id: string;
  email: string;
  accountStatus: AccountStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
  roles: string[];
  permissions: string[];
}

export interface PublicSessionDto {
  id: string;
  context: SessionContext;
  authenticationLevel: AuthenticationLevel;
  mfaVerifiedAt: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface PublicSessionListItemDto extends PublicSessionDto {
  isCurrent: boolean;
  userAgentSummary: string | null;
}

export interface AuthCsrfData {
  csrfToken: string;
}

export interface AuthMessageData {
  message: string;
}

export interface AuthSessionData {
  user: PublicUserDto;
  session: PublicSessionDto;
}

export interface AuthSessionListData {
  sessions: PublicSessionListItemDto[];
}

/**
 * Explicit allowlist mapper preventing accidental serialization of passwordHash,
 * lockout internals, or Prisma-specific properties in public API responses.
 */
export function toPublicUserDto(input: {
  id: string;
  email: string;
  accountStatus: AccountStatus;
  emailVerifiedAt: Date | string | null;
  createdAt: Date | string;
  roles?: string[];
  permissions?: string[];
}): PublicUserDto {
  return {
    id: input.id,
    email: input.email,
    accountStatus: input.accountStatus,
    emailVerifiedAt:
      input.emailVerifiedAt instanceof Date
        ? input.emailVerifiedAt.toISOString()
        : input.emailVerifiedAt,
    createdAt: input.createdAt instanceof Date ? input.createdAt.toISOString() : input.createdAt,
    roles: [...(input.roles ?? [])],
    permissions: [...(input.permissions ?? [])],
  };
}

/**
 * Explicit allowlist mapper preventing accidental serialization of session tokenHash.
 */
export function toPublicSessionDto(input: {
  id: string;
  context: SessionContext;
  authenticationLevel: AuthenticationLevel;
  mfaVerifiedAt: Date | string | null;
  createdAt: Date | string;
  lastSeenAt: Date | string;
  expiresAt: Date | string;
}): PublicSessionDto {
  return {
    id: input.id,
    context: input.context,
    authenticationLevel: input.authenticationLevel,
    mfaVerifiedAt:
      input.mfaVerifiedAt instanceof Date ? input.mfaVerifiedAt.toISOString() : input.mfaVerifiedAt,
    createdAt: input.createdAt instanceof Date ? input.createdAt.toISOString() : input.createdAt,
    lastSeenAt:
      input.lastSeenAt instanceof Date ? input.lastSeenAt.toISOString() : input.lastSeenAt,
    expiresAt: input.expiresAt instanceof Date ? input.expiresAt.toISOString() : input.expiresAt,
  };
}

export function toPublicSessionListItemDto(
  input: {
    id: string;
    context: SessionContext;
    authenticationLevel: AuthenticationLevel;
    mfaVerifiedAt: Date | string | null;
    createdAt: Date | string;
    lastSeenAt: Date | string;
    expiresAt: Date | string;
    userAgentSummary?: string | null;
  },
  currentSessionId: string,
): PublicSessionListItemDto {
  return {
    ...toPublicSessionDto(input),
    isCurrent: input.id === currentSessionId,
    userAgentSummary: input.userAgentSummary ?? null,
  };
}
