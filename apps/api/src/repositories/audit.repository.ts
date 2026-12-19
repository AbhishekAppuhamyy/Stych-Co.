import type { AuthAuditEventType, Prisma, PrismaClient } from "../generated/prisma/client.js";

export interface CreateAuthAuditEventInput {
  eventType: AuthAuditEventType;
  actorUserId?: string | null;
  targetUserId?: string | null;
  requestId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export class AuditRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateAuthAuditEventInput) {
    return this.prisma.authAuditEvent.create({
      data: {
        eventType: input.eventType,
        actorUserId: input.actorUserId ?? null,
        targetUserId: input.targetUserId ?? null,
        requestId: input.requestId ?? null,
        ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
      },
      select: {
        id: true,
        eventType: true,
        actorUserId: true,
        targetUserId: true,
        requestId: true,
        metadata: true,
        createdAt: true,
      },
    });
  }

  async findRecentByTargetUser(targetUserId: string, limit = 50) {
    return this.prisma.authAuditEvent.findMany({
      where: { targetUserId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        eventType: true,
        actorUserId: true,
        targetUserId: true,
        requestId: true,
        metadata: true,
        createdAt: true,
      },
    });
  }
}
