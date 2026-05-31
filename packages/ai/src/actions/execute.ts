import type { Prisma } from "@prisma/client";
import type { PrismaClient } from "@locintertp/db";
import { hasPermission } from "@locintertp/auth";
import type { Role } from "@locintertp/auth";
import { writeAuditLog } from "../audit/log";
import { classifyAction } from "../guardrails/action-policy";

export type ExecuteResult = {
  id: string;
  status: "executed" | "blocked" | "failed" | "noop";
  result?: Record<string, unknown> | null;
};

function nowIso() {
  return new Date().toISOString();
}

async function executeActionByType(params: {
  prisma: PrismaClient;
  tenantId: string;
  actionType: string;
  payload: Record<string, unknown>;
  clientId?: string | null;
}): Promise<Record<string, unknown>> {
  const { prisma, tenantId, actionType, payload } = params;

  switch (actionType) {
    case "draft_quote": {
      const content = payload.content && typeof payload.content === "object" ? payload.content : payload;
      const row = await prisma.quote.create({
        data: {
          tenantId,
          clientId: params.clientId ?? null,
          status: "draft",
          content: content as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
      return { quoteId: row.id, status: "draft", createdAt: nowIso() };
    }
    case "create_task": {
      const title = typeof payload.title === "string" ? payload.title : "Tâche (proposée)";
      const description = typeof payload.description === "string" ? payload.description : null;
      const row = await prisma.task.create({
        data: {
          tenantId,
          clientId: params.clientId ?? null,
          title,
          description,
          status: "todo",
        },
        select: { id: true },
      });
      return { taskId: row.id, createdAt: nowIso() };
    }
    case "draft_message": {
      // Safe: no external send here. Return as a draft artifact only.
      const to = typeof payload.to === "string" ? payload.to : null;
      const body = typeof payload.body === "string" ? payload.body : null;
      return { draft: { to, body }, createdAt: nowIso() };
    }
    case "propose_status_update": {
      // Safe: proposal only. Real status changes should be implemented per-domain later.
      return { proposal: payload, createdAt: nowIso() };
    }
    case "create_summary": {
      // Safe: store as result only; actual file storage/integration comes next step.
      const summary = typeof payload.summary === "string" ? payload.summary : JSON.stringify(payload).slice(0, 4000);
      return { summary, createdAt: nowIso() };
    }
    default: {
      // Fail closed: unknown actions should not execute automatically.
      throw new Error("unknown_action_executor");
    }
  }
}

/**
 * Exécute une action approuvée (ou non-sensible) de façon idempotente.
 * - Ne s’exécute qu’une fois : si déjà `executed_at` / status `executed`, retourne noop.
 * - Refuse si tier policy = blocked.
 */
export async function executeApprovedAction(params: {
  prisma: PrismaClient;
  tenantId: string;
  executorUserId: string;
  role: Role;
  actionId: string;
}): Promise<ExecuteResult> {
  if (!hasPermission(params.role, "actions:approve")) {
    // Execution is an admin capability (same as approve)
    throw new Error("actions:execute_denied");
  }

  const action = await params.prisma.aiAction.findFirst({
    where: { id: params.actionId, tenantId: params.tenantId },
  });
  if (!action) throw new Error("action_not_found");

  if (action.executedAt || action.status === "executed") {
    return { id: action.id, status: "noop", result: (action.result ?? null) as any };
  }

  const tier = classifyAction(action.actionType);
  if (tier === "blocked") {
    await writeAuditLog({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actorId: params.executorUserId,
      actorType: "user",
      eventType: "action_execute_blocked",
      entityType: "ai_action",
      entityId: action.id,
      payload: { actionType: action.actionType, reason: "action_blocked_by_policy" },
    });
    return { id: action.id, status: "blocked" };
  }

  if (action.requiresApproval && action.status !== "approved") {
    throw new Error("action_not_approved");
  }

  try {
    const result = await executeActionByType({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actionType: action.actionType,
      payload: (action.payload ?? {}) as Record<string, unknown>,
      clientId: action.clientId,
    });

    // Idempotent finalize: only update if still not executed
    const updated = await params.prisma.aiAction.updateMany({
      where: { id: action.id, tenantId: params.tenantId, executedAt: null },
      data: {
        status: "executed",
        result: result as Prisma.InputJsonValue,
        executedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    await writeAuditLog({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actorId: params.executorUserId,
      actorType: "user",
      eventType: "action_executed",
      entityType: "ai_action",
      entityId: action.id,
      payload: { actionType: action.actionType, updatedCount: updated.count },
    });

    return { id: action.id, status: "executed", result };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "execute_failed";
    await params.prisma.aiAction.update({
      where: { id: action.id },
      data: {
        status: "failed",
        result: { error: msg, at: nowIso() } as Prisma.InputJsonValue,
        updatedAt: new Date(),
      },
    });
    await writeAuditLog({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actorId: params.executorUserId,
      actorType: "user",
      eventType: "action_execute_failed",
      entityType: "ai_action",
      entityId: action.id,
      payload: { actionType: action.actionType, error: msg },
    });
    return { id: action.id, status: "failed", result: { error: msg } };
  }
}

