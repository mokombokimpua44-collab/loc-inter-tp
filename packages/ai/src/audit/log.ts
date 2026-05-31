import type { Prisma } from "@prisma/client";
import type { ActorType, PrismaClient } from "@locintertp/db";

export async function writeAuditLog(params: {
  prisma: PrismaClient;
  tenantId: string;
  actorId: string | null;
  actorType: ActorType;
  eventType: string;
  entityType?: string | null;
  entityId?: string | null;
  payload?: Record<string, unknown>;
}): Promise<void> {
  await params.prisma.auditLog.create({
    data: {
      tenantId: params.tenantId,
      actorId: params.actorId,
      actorType: params.actorType,
      eventType: params.eventType,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      payload: (params.payload ?? {}) as Prisma.InputJsonValue,
    },
  });
}
