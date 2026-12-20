import type {
  AccountStatus,
  AuthenticationLevel,
  PrismaClient,
  SessionContext,
} from "../generated/prisma/client.js";

export interface CreateSessionRecordInput {
  userId: string;
  tokenHash: string;
  context: SessionContext;
  authenticationLevel: AuthenticationLevel;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  mfaVerifiedAt?: Date | null;
  userAgentSummary?: string | null;
}

export interface SessionWithIdentity {
  id: string;
  userId: string;
  tokenHash: string;
  context: SessionContext;
  authenticationLevel: AuthenticationLevel;
  mfaVerifiedAt: Date | null;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
  user: {
    id: string;
    email: string;
    accountStatus: AccountStatus;
    emailVerifiedAt: Date | null;
    deletedAt: Date | null;
    userRoles: Array<{
      role: {
        code: string;
        rolePermissions: Array<{
          permission: {
            code: string;
          };
        }>;
      };
    }>;
  };
}

export class SessionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateSessionRecordInput) {
    return this.prisma.session.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        context: input.context,
        authenticationLevel: input.authenticationLevel,
        expiresAt: input.expiresAt,
        absoluteExpiresAt: input.absoluteExpiresAt,
        mfaVerifiedAt: input.mfaVerifiedAt ?? null,
        userAgentSummary: input.userAgentSummary ?? null,
      },
      select: {
        id: true,
        userId: true,
        context: true,
        authenticationLevel: true,
        mfaVerifiedAt: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
      },
    });
  }

  async findByTokenHashWithIdentity(tokenHash: string): Promise<SessionWithIdentity | null> {
    return this.prisma.session.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        tokenHash: true,
        context: true,
        authenticationLevel: true,
        mfaVerifiedAt: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
        revokedAt: true,
        revokedReason: true,
        user: {
          select: {
            id: true,
            email: true,
            accountStatus: true,
            emailVerifiedAt: true,
            deletedAt: true,
            userRoles: {
              select: {
                role: {
                  select: {
                    code: true,
                    rolePermissions: {
                      select: {
                        permission: {
                          select: {
                            code: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async touchLastSeen(sessionId: string, lastSeenAt: Date, nextExpiresAt: Date): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        lastSeenAt,
        expiresAt: nextExpiresAt,
      },
    });
  }

  async rotateTokenHash(
    sessionId: string,
    newTokenHash: string,
    nextExpiresAt: Date,
    mfaVerifiedAt?: Date | null,
    authenticationLevel?: AuthenticationLevel,
  ) {
    return this.prisma.session.update({
      where: { id: sessionId },
      data: {
        tokenHash: newTokenHash,
        lastSeenAt: new Date(),
        expiresAt: nextExpiresAt,
        ...(mfaVerifiedAt !== undefined ? { mfaVerifiedAt } : {}),
        ...(authenticationLevel !== undefined ? { authenticationLevel } : {}),
      },
      select: {
        id: true,
        userId: true,
        context: true,
        authenticationLevel: true,
        mfaVerifiedAt: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
      },
    });
  }

  async revokeById(
    sessionId: string,
    reason: string,
    revokedAt: Date = new Date(),
  ): Promise<boolean> {
    const result = await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt, revokedReason: reason },
    });
    return result.count > 0;
  }

  async revokeAllForUser(
    userId: string,
    reason: string,
    options?: { excludeSessionId?: string; context?: SessionContext },
  ): Promise<number> {
    const result = await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(options?.excludeSessionId ? { id: { not: options.excludeSessionId } } : {}),
        ...(options?.context ? { context: options.context } : {}),
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async deleteExpired(cutoff: Date = new Date()): Promise<number> {
    const result = await this.prisma.session.deleteMany({
      where: {
        OR: [{ expiresAt: { lte: cutoff } }, { absoluteExpiresAt: { lte: cutoff } }],
      },
    });
    return result.count;
  }

  async findActiveByUserId(userId: string, now: Date = new Date(), limit = 25) {
    return this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
        absoluteExpiresAt: { gt: now },
      },
      orderBy: { lastSeenAt: "desc" },
      take: limit,
      select: {
        id: true,
        context: true,
        authenticationLevel: true,
        mfaVerifiedAt: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
        userAgentSummary: true,
      },
    });
  }

  async findByIdForUser(sessionId: string, userId: string) {
    return this.prisma.session.findFirst({
      where: { id: sessionId, userId },
      select: {
        id: true,
        userId: true,
        context: true,
        authenticationLevel: true,
        mfaVerifiedAt: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
        revokedAt: true,
      },
    });
  }
}
