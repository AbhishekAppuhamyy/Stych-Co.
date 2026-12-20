import type { PrismaClient } from "../generated/prisma/client.js";

export interface ConsumedTokenResult {
  consumed: boolean;
  userId?: string;
}

export class VerificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Invalidates any previous unconsumed email verification tokens for the user
   * and creates a new single-use token digest inside a single transaction.
   */
  async issueEmailVerificationToken(userId: string, tokenHash: string, expiresAt: Date) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      return tx.emailVerificationToken.create({
        data: { userId, tokenHash, expiresAt },
        select: { id: true, userId: true, expiresAt: true, createdAt: true },
      });
    });
  }

  /**
   * Atomically consumes a single-use email verification token.
   * Conditional updateMany prevents concurrent replay race conditions.
   */
  async consumeEmailVerificationToken(
    tokenHash: string,
    now: Date = new Date(),
  ): Promise<ConsumedTokenResult> {
    return this.prisma.$transaction(async (tx) => {
      const token = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true },
      });

      if (!token) {
        return { consumed: false };
      }

      const updated = await tx.emailVerificationToken.updateMany({
        where: {
          id: token.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (updated.count !== 1) {
        return { consumed: false };
      }

      return { consumed: true, userId: token.userId };
    });
  }

  /**
   * Invalidates any previous unconsumed password reset tokens for the user
   * and creates a new single-use token digest inside a single transaction.
   */
  async issuePasswordResetToken(userId: string, tokenHash: string, expiresAt: Date) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      return tx.passwordResetToken.create({
        data: { userId, tokenHash, expiresAt },
        select: { id: true, userId: true, expiresAt: true, createdAt: true },
      });
    });
  }

  /**
   * Atomically consumes a single-use password reset token.
   */
  async consumePasswordResetToken(
    tokenHash: string,
    now: Date = new Date(),
  ): Promise<ConsumedTokenResult> {
    return this.prisma.$transaction(async (tx) => {
      const token = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true },
      });

      if (!token) {
        return { consumed: false };
      }

      const updated = await tx.passwordResetToken.updateMany({
        where: {
          id: token.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (updated.count !== 1) {
        return { consumed: false };
      }

      return { consumed: true, userId: token.userId };
    });
  }

  async findLatestEmailVerificationToken(userId: string) {
    return this.prisma.emailVerificationToken.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, expiresAt: true, consumedAt: true },
    });
  }

  async invalidateAllEmailVerificationTokens(
    userId: string,
    now: Date = new Date(),
  ): Promise<number> {
    const result = await this.prisma.emailVerificationToken.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: now },
    });
    return result.count;
  }

  async findLatestPasswordResetToken(userId: string) {
    return this.prisma.passwordResetToken.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, expiresAt: true, consumedAt: true },
    });
  }

  async invalidateAllPasswordResetTokens(userId: string, now: Date = new Date()): Promise<number> {
    const result = await this.prisma.passwordResetToken.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: now },
    });
    return result.count;
  }

  async upsertPendingMfaCredential(
    userId: string,
    encryptedSecret: string,
    encryptionKeyVersion: string,
  ) {
    return this.prisma.mfaCredential.upsert({
      where: { userId },
      update: {
        encryptedSecret,
        encryptionKeyVersion,
        verifiedAt: null,
        enabledAt: null,
        disabledAt: null,
        lastAcceptedTimeStep: null,
      },
      create: {
        userId,
        encryptedSecret,
        encryptionKeyVersion,
      },
      select: {
        id: true,
        userId: true,
        encryptionKeyVersion: true,
        verifiedAt: true,
        enabledAt: true,
        disabledAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findMfaCredentialByUserId(userId: string) {
    return this.prisma.mfaCredential.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        encryptedSecret: true,
        encryptionKeyVersion: true,
        verifiedAt: true,
        enabledAt: true,
        disabledAt: true,
        lastAcceptedTimeStep: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Replaces all unconsumed MFA recovery codes for a user atomically.
   */
  async replaceMfaRecoveryCodes(userId: string, codeHashes: string[]): Promise<number> {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      await tx.mfaRecoveryCode.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      const created = await tx.mfaRecoveryCode.createMany({
        data: codeHashes.map((codeHash) => ({
          userId,
          codeHash,
        })),
      });

      return created.count;
    });
  }

  /**
   * Atomically consumes a single-use MFA recovery code for the given user.
   */
  async consumeMfaRecoveryCode(
    userId: string,
    codeHash: string,
    now: Date = new Date(),
  ): Promise<boolean> {
    const updated = await txOrPrismaUpdate(this.prisma, userId, codeHash, now);
    return updated === 1;
  }
}

async function txOrPrismaUpdate(
  prisma: PrismaClient,
  userId: string,
  codeHash: string,
  now: Date,
): Promise<number> {
  const updated = await prisma.mfaRecoveryCode.updateMany({
    where: {
      userId,
      codeHash,
      consumedAt: null,
    },
    data: { consumedAt: now },
  });
  return updated.count;
}
