import { normalizeEmail } from "@stychco/shared";
import type { AccountStatus, PrismaClient } from "../generated/prisma/client.js";

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  accountStatus?: AccountStatus;
}

export interface SafeUserRecord {
  id: string;
  email: string;
  normalizedEmail: string;
  accountStatus: AccountStatus;
  emailVerifiedAt: Date | null;
  passwordChangedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface AuthLookupUserRecord extends SafeUserRecord {
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
}

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  normalizedEmail: true,
  accountStatus: true,
  emailVerifiedAt: true,
  passwordChangedAt: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const;

const AUTH_LOOKUP_USER_SELECT = {
  ...SAFE_USER_SELECT,
  passwordHash: true,
  failedLoginAttempts: true,
  lockedUntil: true,
} as const;

export class UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateUserInput): Promise<SafeUserRecord> {
    const normalized = normalizeEmail(input.email);
    return this.prisma.user.create({
      data: {
        email: input.email.trim(),
        normalizedEmail: normalized,
        passwordHash: input.passwordHash,
        accountStatus: input.accountStatus ?? "PENDING_VERIFICATION",
      },
      select: SAFE_USER_SELECT,
    });
  }

  async findSafeById(id: string): Promise<SafeUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  }

  async findForAuthByEmail(email: string): Promise<AuthLookupUserRecord | null> {
    const normalized = normalizeEmail(email);
    return this.prisma.user.findUnique({
      where: { normalizedEmail: normalized },
      select: AUTH_LOOKUP_USER_SELECT,
    });
  }

  async markEmailVerified(userId: string, verifiedAt: Date = new Date()): Promise<SafeUserRecord> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        emailVerifiedAt: verifiedAt,
        accountStatus: "ACTIVE",
      },
      select: SAFE_USER_SELECT,
    });
  }

  async updateAccountStatus(userId: string, status: AccountStatus): Promise<SafeUserRecord> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { accountStatus: status },
      select: SAFE_USER_SELECT,
    });
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string,
    changedAt: Date = new Date(),
  ): Promise<SafeUserRecord> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        passwordChangedAt: changedAt,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      select: SAFE_USER_SELECT,
    });
  }

  async recordFailedLogin(userId: string, lockThreshold = 5, lockDurationMs = 15 * 60 * 1000) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
      select: { id: true, failedLoginAttempts: true, lockedUntil: true },
    });

    if (updated.failedLoginAttempts >= lockThreshold) {
      const lockedUntil = new Date(Date.now() + lockDurationMs);
      return this.prisma.user.update({
        where: { id: userId },
        data: { lockedUntil },
        select: { id: true, failedLoginAttempts: true, lockedUntil: true },
      });
    }

    return updated;
  }

  async recordSuccessfulLogin(userId: string, loginAt: Date = new Date()): Promise<SafeUserRecord> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        lastLoginAt: loginAt,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      select: SAFE_USER_SELECT,
    });
  }
}
