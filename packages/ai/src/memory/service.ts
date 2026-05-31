import type { Prisma } from "@prisma/client";
import { MEMORY_VALUE_MAX_CHARS } from "@locintertp/config";
import type { MemoryType, PrismaClient } from "@locintertp/db";
import { hasPermission, isStaffRole } from "@locintertp/auth";
import type { Role } from "@locintertp/auth";
import { writeAuditLog } from "../audit/log";
import type { ActorType } from "@locintertp/db";

export interface MemoryReadResult {
  session: { key: string; value: Record<string, unknown> }[];
  summaries: { key: string; value: Record<string, unknown> }[];
  longTerm: { key: string; value: Record<string, unknown> }[];
  policy: { key: string; value: Record<string, unknown> }[];
}

/**
 * Lecture mémoire filtrée — jamais de requête sans tenantId explicite.
 */
export async function readMemoryBundle(params: {
  prisma: PrismaClient;
  tenantId: string;
  role: Role;
  /** permission codes Supabase (public.permissions.code) effectives pour ce tenant */
  permissionCodes?: string[] | null;
  actorId?: string | null;
  actorType?: ActorType;
  clientId?: string | null;
  conversationId?: string | null;
}): Promise<MemoryReadResult> {
  const { prisma, tenantId, clientId, conversationId } = params;

  if (conversationId) {
    const conv = await prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      select: { id: true },
    });
    if (!conv) throw new Error("conversation_not_found_or_tenant");
  }

  const canSeePolicy = isStaffRole(params.role);
  const canSeeLongTerm = isStaffRole(params.role) || params.role === "client_user" || params.role === "partner_user";

  // Session + summaries: isolation par conversation (sourceConversationId) pour éviter les fuites quand clientId=null.
  const sessionWhere = conversationId
    ? { tenantId, active: true, memoryType: "session" as const, sourceConversationId: conversationId }
    : { tenantId, active: true, memoryType: "session" as const, clientId: null };

  const summaryWhere = conversationId
    ? { tenantId, active: true, memoryType: "summary" as const, sourceConversationId: conversationId }
    : { tenantId, active: true, memoryType: "summary" as const, clientId: null };

  // Long-term: toujours par client (si pas de client → rien).
  const longTermWhere =
    canSeeLongTerm && clientId
      ? { tenantId, active: true, memoryType: "long_term" as const, clientId }
      : null;

  const [session, summaries, longTerm, policy] = await Promise.all([
    prisma.memoryItem.findMany({
      where: sessionWhere,
      orderBy: { updatedAt: "desc" },
      take: 40,
      select: { key: true, value: true },
    }),
    prisma.memoryItem.findMany({
      where: summaryWhere,
      orderBy: { updatedAt: "desc" },
      take: 12,
      select: { key: true, value: true },
    }),
    longTermWhere
      ? prisma.memoryItem.findMany({
          where: longTermWhere,
          orderBy: { updatedAt: "desc" },
          take: 30,
          select: { key: true, value: true },
        })
      : Promise.resolve([]),
    canSeePolicy
      ? prisma.memoryItem.findMany({
          where: { tenantId, active: true, memoryType: "policy", clientId: null },
          orderBy: { updatedAt: "desc" },
          take: 20,
          select: { key: true, value: true },
        })
      : Promise.resolve([]),
  ]);

  if (params.actorType) {
    await writeAuditLog({
      prisma,
      tenantId,
      actorId: params.actorId ?? null,
      actorType: params.actorType,
      eventType: "memory_bundle_read",
      entityType: "conversation",
      entityId: conversationId ?? null,
      payload: {
        clientId: clientId ?? null,
        role: params.role,
        permissionCodes: params.permissionCodes ?? [],
        counts: {
          session: session.length,
          summaries: summaries.length,
          longTerm: longTerm.length,
          policy: policy.length,
        },
      },
    });
  }

  return {
    session: session.map((r) => ({ key: r.key, value: asRecord(r.value) })),
    summaries: summaries.map((r) => ({ key: r.key, value: asRecord(r.value) })),
    longTerm: longTerm.map((r) => ({ key: r.key, value: asRecord(r.value) })),
    policy: policy.map((r) => ({ key: r.key, value: asRecord(r.value) })),
  };
}

/** Texte compact pour injection dans le prompt système (aucune fuite hors filtres tenant/client). */
export function formatMemoryBundleForPrompt(bundle: MemoryReadResult): string {
  const blocks: string[] = [];
  if (bundle.policy.length) {
    blocks.push(
      "Politiques / garde-fous :",
      ...bundle.policy.slice(0, 8).map((p) => `- ${p.key}: ${JSON.stringify(p.value).slice(0, 600)}`)
    );
  }
  if (bundle.longTerm.length) {
    blocks.push(
      "Mémoire long terme (client) :",
      ...bundle.longTerm.slice(0, 12).map((p) => `- ${p.key}: ${JSON.stringify(p.value).slice(0, 500)}`)
    );
  }
  if (bundle.summaries.length) {
    blocks.push(
      "Synthèses récentes :",
      ...bundle.summaries.slice(0, 6).map((p) => `- ${p.key}: ${JSON.stringify(p.value).slice(0, 800)}`)
    );
  }
  if (bundle.session.length) {
    blocks.push(
      "Session / court terme :",
      ...bundle.session.slice(0, 15).map((p) => `- ${p.key}: ${JSON.stringify(p.value).slice(0, 400)}`)
    );
  }
  if (!blocks.length) return "";
  return blocks.join("\n").slice(0, 14_000);
}

function asRecord(v: unknown): Record<string, unknown> {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return { _value: v as string };
}

const writeSchemaKeys = /^[a-z0-9_.:-]{1,120}$/i;

export async function writeMemoryItem(params: {
  prisma: PrismaClient;
  tenantId: string;
  role: Role;
  permissionCodes?: string[] | null;
  actorId?: string | null;
  actorType?: ActorType;
  clientId?: string | null;
  memoryType: MemoryType;
  key: string;
  value: Record<string, unknown>;
  sourceConversationId?: string | null;
  confidence?: number;
}): Promise<{ id: string }> {
  if (!hasPermission(params.role, "memory:write")) {
    throw new Error("memory_write_denied");
  }
  if (!writeSchemaKeys.test(params.key)) {
    throw new Error("memory_key_invalid");
  }
  const raw = JSON.stringify(params.value);
  if (raw.length > MEMORY_VALUE_MAX_CHARS) {
    throw new Error("memory_value_too_large");
  }

  if (params.clientId) {
    const c = await params.prisma.client.findFirst({
      where: { id: params.clientId, tenantId: params.tenantId },
      select: { id: true },
    });
    if (!c) throw new Error("client_not_in_tenant");
  }

  if (params.sourceConversationId) {
    const conv = await params.prisma.conversation.findFirst({
      where: { id: params.sourceConversationId, tenantId: params.tenantId },
      select: { id: true },
    });
    if (!conv) throw new Error("conversation_not_in_tenant");
  }

  const row = await params.prisma.memoryItem.create({
    data: {
      tenantId: params.tenantId,
      clientId: params.clientId ?? null,
      memoryType: params.memoryType,
      key: params.key,
      value: params.value as Prisma.InputJsonValue,
      sourceConversationId: params.sourceConversationId ?? null,
      confidence: params.confidence ?? 1,
    },
    select: { id: true },
  });

  if (params.actorType) {
    await writeAuditLog({
      prisma: params.prisma,
      tenantId: params.tenantId,
      actorId: params.actorId ?? null,
      actorType: params.actorType,
      eventType: "memory_item_write",
      entityType: "memory_item",
      entityId: row.id,
      payload: {
        memoryType: params.memoryType,
        key: params.key,
        clientId: params.clientId ?? null,
        sourceConversationId: params.sourceConversationId ?? null,
        confidence: params.confidence ?? 1,
      },
    });
  }

  return { id: row.id };
}
