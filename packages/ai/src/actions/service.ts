import { canExecuteSensitiveWithoutApproval, hasPermission } from "@locintertp/auth";
import type { Role } from "@locintertp/auth";
import type { Prisma } from "@prisma/client";
import type { AiActionStatus, PrismaClient } from "@locintertp/db";
import { guardAction } from "../guardrails/action-policy";
import { writeAuditLog } from "../audit/log";

export async function createControlledAction(params: {
  prisma: PrismaClient;
  tenantId: string;
  userId: string;
  role: Role;
  actionType: string;
  idempotencyKey?: string | null;
  payload: Record<string, unknown>;
  conversationId?: string | null;
  clientId?: string | null;
}): Promise<{ id: string; status: AiActionStatus; requiresApproval: boolean }> {
  if (!hasPermission(params.role, "actions:create")) {
    throw new Error("actions:create_denied");
  }

  const g = guardAction({ actionType: params.actionType, role: params.role });
  if (!g.ok && g.tier === "blocked") {
    await writeAuditLog({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actorId: params.userId,
      actorType: "ai",
      eventType: "action_blocked",
      entityType: "ai_action",
      payload: { actionType: params.actionType, reason: g.reason },
    });
    throw new Error(g.reason ?? "action_blocked");
  }

  const requiresApproval =
    g.tier === "approval_required" &&
    !canExecuteSensitiveWithoutApproval(params.role);

  const status: AiActionStatus = requiresApproval ? "needs_approval" : "pending";

  const row = await params.prisma.aiAction.create({
    data: {
      tenantId: params.tenantId,
      conversationId: params.conversationId ?? null,
      clientId: params.clientId ?? null,
      actionType: params.actionType,
      idempotencyKey: params.idempotencyKey ?? null,
      payload: params.payload as Prisma.InputJsonValue,
      status,
      requiresApproval,
      createdBy: params.userId,
    },
    select: { id: true, status: true, requiresApproval: true },
  });

  await writeAuditLog({
    prisma: params.prisma,
    tenantId: params.tenantId,
    actorId: params.userId,
    actorType: "user",
    eventType: "action_created",
    entityType: "ai_action",
    entityId: row.id,
    payload: { actionType: params.actionType, status: row.status },
  });

  return {
    id: row.id,
    status: row.status,
    requiresApproval: row.requiresApproval,
  };
}

export async function approveAction(params: {
  prisma: PrismaClient;
  tenantId: string;
  approverUserId: string;
  role: Role;
  actionId: string;
  approved: boolean;
  reason?: string | null;
}): Promise<void> {
  if (!hasPermission(params.role, "actions:approve")) {
    throw new Error("actions:approve_denied");
  }

  const action = await params.prisma.aiAction.findFirst({
    where: { id: params.actionId, tenantId: params.tenantId },
  });
  if (!action) throw new Error("action_not_found");

  await params.prisma.$transaction([
    params.prisma.actionApproval.create({
      data: {
        tenantId: params.tenantId,
        aiActionId: action.id,
        approvedBy: params.approverUserId,
        approved: params.approved,
        reason: params.reason ?? null,
      },
    }),
    params.prisma.aiAction.update({
      where: { id: action.id },
      data: {
        status: params.approved ? "approved" : "blocked",
        updatedAt: new Date(),
      },
    }),
  ]);

  await writeAuditLog({
    prisma: params.prisma,
    tenantId: params.tenantId,
    actorId: params.approverUserId,
    actorType: "user",
    eventType: params.approved ? "action_approved" : "action_rejected",
    entityType: "ai_action",
    entityId: action.id,
    payload: { reason: params.reason },
  });
}
