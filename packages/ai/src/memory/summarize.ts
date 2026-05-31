import { MEMORY_SUMMARY_MESSAGE_THRESHOLD } from "@locintertp/config";
import type { PrismaClient } from "@locintertp/db";
import { writeMemoryItem } from "./service";
import type { Role } from "@locintertp/auth";
import { writeAuditLog } from "../audit/log";

/**
 * Si le fil de messages dépasse le seuil, crée une entrée mémoire « summary » (idempotente par clé dérivée).
 */
export async function maybeAutoSummarizeConversation(params: {
  prisma: PrismaClient;
  tenantId: string;
  role: Role;
  actorId?: string | null;
  conversationId: string;
  clientId?: string | null;
}): Promise<{ triggered: boolean; summaryKey?: string }> {
  const { prisma, tenantId, conversationId } = params;

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, tenantId },
    select: { id: true },
  });
  if (!conv) throw new Error("conversation_not_found");

  const count = await prisma.conversationMessage.count({
    where: { tenantId, conversationId },
  });

  if (count < MEMORY_SUMMARY_MESSAGE_THRESHOLD) {
    return { triggered: false };
  }

  const summaryKey = `auto_summary_${conversationId}_${Math.floor(count / MEMORY_SUMMARY_MESSAGE_THRESHOLD)}`;

  const existing = await prisma.memoryItem.findFirst({
    where: {
      tenantId,
      key: summaryKey,
      memoryType: "summary",
    },
  });

  if (existing) {
    return { triggered: false, summaryKey };
  }

  const recent = await prisma.conversationMessage.findMany({
    where: { tenantId, conversationId },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { senderRole: true, content: true },
  });

  const text = recent
    .reverse()
    .map((m) => `${m.senderRole}: ${m.content}`)
    .join("\n")
    .slice(0, 12_000);

  await writeMemoryItem({
    prisma: params.prisma,
    tenantId,
    role: params.role,
    actorId: params.actorId ?? null,
    actorType: params.actorId ? "user" : "system",
    clientId: params.clientId ?? null,
    memoryType: "summary",
    key: summaryKey,
    value: {
      excerpt: text,
      messageCount: count,
      generatedAt: new Date().toISOString(),
    },
    sourceConversationId: conversationId,
    confidence: 0.85,
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      summary: `Synthèse automatique (${summaryKey}) — voir memory_items.`,
    },
  });

  await writeAuditLog({
    prisma,
    tenantId,
    actorId: params.actorId ?? null,
    actorType: params.actorId ? "user" : "system",
    eventType: "conversation_auto_summarized",
    entityType: "conversation",
    entityId: conversationId,
    payload: { summaryKey, messageCount: count },
  });

  return { triggered: true, summaryKey };
}
