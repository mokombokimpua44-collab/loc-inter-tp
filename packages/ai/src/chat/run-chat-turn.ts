import Anthropic from "@anthropic-ai/sdk";
import type { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import type { Channel, PrismaClient, SenderRole } from "@locintertp/db";
import type { TenantContext } from "../types";
import {
  formatMemoryBundleForPrompt,
  readMemoryBundle,
  writeMemoryItem,
} from "../memory/service";
import { maybeAutoSummarizeConversation } from "../memory/summarize";
import { writeAuditLog } from "../audit/log";
import { createControlledAction } from "../actions/service";

export type ChatTurnInput = {
  prisma: PrismaClient;
  ctx: TenantContext;
  conversationId?: string | null;
  channel: Channel;
  clientId?: string | null;
  userMessage: string;
  uiContext?: Record<string, unknown> | null;
  systemPreamble: string[];
  model?: string | null;
  maxTokens?: number | null;
  temperature?: number | null;
  apiKey?: string | null;
};

export async function runChatTurn(params: ChatTurnInput): Promise<{
  traceId: string;
  conversationId: string;
  reply: string;
  memory: { read: { session: number; summaries: number; longTerm: number; policy: number }; sessionWritten: boolean };
  summarization: { triggered: boolean; summaryKey?: string };
}> {
  const traceId = randomUUID();
  const conversationId = params.conversationId ?? randomUUID();

  // Ensure conversation belongs to tenant
  const existing = await params.prisma.conversation.findFirst({
    where: { id: conversationId, tenantId: params.ctx.tenantId },
    select: { id: true },
  });

  if (!existing) {
    await params.prisma.conversation.create({
      data: {
        id: conversationId,
        tenantId: params.ctx.tenantId,
        clientId: params.clientId ?? null,
        channel: params.channel,
        status: "active",
        title: (params.uiContext?.title as string | undefined) ?? null,
      },
    });
  }

  const memoryBundle = await readMemoryBundle({
    prisma: params.prisma,
    tenantId: params.ctx.tenantId,
    role: params.ctx.role,
    permissionCodes: params.ctx.permissionCodes,
    actorId: params.ctx.userId,
    actorType: "user",
    clientId: params.clientId ?? null,
    conversationId,
  });

  const memoryBlock = formatMemoryBundleForPrompt(memoryBundle);

  await params.prisma.conversationMessage.create({
    data: {
      id: randomUUID(),
      tenantId: params.ctx.tenantId,
      conversationId,
      senderRole: "user" as SenderRole,
      content: params.userMessage,
      metadata: {
        ...(params.uiContext ?? {}),
        traceId,
      } as Prisma.InputJsonValue,
    },
  });

  const apiKey = params.apiKey ?? process.env.ANTHROPIC_API_KEY ?? null;
  const model = params.model ?? process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-20241022";

  let reply =
    "Assistant non configuré (ANTHROPIC_API_KEY). Le message a été enregistré, avec audit et isolation tenant/client.";

  if (apiKey) {
    const anthropic = new Anthropic({ apiKey });
    const system = [
      ...params.systemPreamble,
      memoryBlock ? `\n--- Mémoire autorisée ---\n${memoryBlock}` : "",
      params.uiContext ? `\nContexte interface : ${JSON.stringify(params.uiContext).slice(0, 4000)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const recent = await params.prisma.conversationMessage.findMany({
      where: { tenantId: params.ctx.tenantId, conversationId },
      orderBy: { createdAt: "desc" },
      take: 16,
      select: { senderRole: true, content: true },
    });

    const msgs = recent
      .reverse()
      .map((m) =>
        m.senderRole === "user" || m.senderRole === "assistant"
          ? ({
              role: m.senderRole === "user" ? ("user" as const) : ("assistant" as const),
              content: m.content,
            })
          : null
      )
      .filter(Boolean) as { role: "user" | "assistant"; content: string }[];

    const tools: Anthropic.Messages.Tool[] = [
      {
        name: "propose_action",
        description:
          "Proposer une action applicative. Les actions sensibles nécessitent approbation. Ne jamais exécuter directement une action sensible.",
        input_schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            actionType: { type: "string" },
            payload: { type: "object" },
            clientId: { type: ["string", "null"] },
          },
          required: ["actionType", "payload"],
        },
      },
    ];

    try {
      let turn = await anthropic.messages.create({
        model,
        max_tokens: params.maxTokens ?? 3072,
        temperature: params.temperature ?? 0.25,
        system,
        tools,
        messages: msgs.length ? msgs : [{ role: "user", content: params.userMessage }],
      });

      // Handle at most 3 tool cycles for reliability
      for (let i = 0; i < 3; i++) {
        const toolUses = turn.content.filter((b) => b.type === "tool_use");
        if (toolUses.length === 0) break;

        const toolResults: Anthropic.Messages.ToolResultBlockParam[] = [];
        for (const b of toolUses) {
          if (b.type !== "tool_use") continue;
          if (b.name !== "propose_action") {
            toolResults.push({
              type: "tool_result",
              tool_use_id: b.id,
              content: JSON.stringify({ ok: false, error: "unknown_tool" }),
              is_error: true,
            });
            continue;
          }

          const input = b.input as { actionType?: string; payload?: Record<string, unknown>; clientId?: string | null };
          const actionType = typeof input.actionType === "string" ? input.actionType : "";
          const payload = (input.payload ?? {}) as Record<string, unknown>;
          const clientId = typeof input.clientId === "string" ? input.clientId : null;

          const idempotencyKey = randomUUID();

          try {
            const out = await createControlledAction({
              prisma: params.prisma,
              tenantId: params.ctx.tenantId,
              userId: params.ctx.userId,
              role: params.ctx.role,
              actionType,
              idempotencyKey,
              payload,
              conversationId,
              clientId: clientId ?? params.clientId ?? null,
            });
            toolResults.push({
              type: "tool_result",
              tool_use_id: b.id,
              content: JSON.stringify({
                ok: true,
                actionId: out.id,
                status: out.status,
                requiresApproval: out.requiresApproval,
              }),
            });
          } catch (e) {
            toolResults.push({
              type: "tool_result",
              tool_use_id: b.id,
              content: JSON.stringify({ ok: false, error: e instanceof Error ? e.message : "action_failed" }),
              is_error: true,
            });
          }
        }

        turn = await anthropic.messages.create({
          model,
          max_tokens: params.maxTokens ?? 3072,
          temperature: params.temperature ?? 0.25,
          system,
          tools,
          messages: [
            ...(msgs.length
              ? msgs
              : [{ role: "user" as const, content: params.userMessage }]),
            { role: "assistant" as const, content: turn.content },
            { role: "user" as const, content: toolResults },
          ],
        });
      }

      reply = turn.content
        .filter((b) => b.type === "text")
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("");
    } catch (e) {
      reply = `Erreur modèle : ${e instanceof Error ? e.message : "unknown"}`;
    }
  }

  await params.prisma.conversationMessage.create({
    data: {
      id: randomUUID(),
      tenantId: params.ctx.tenantId,
      conversationId,
      senderRole: "assistant" as SenderRole,
      content: reply,
      metadata: { traceId } as Prisma.InputJsonValue,
    },
  });

  let sessionWritten = false;
  try {
    await writeMemoryItem({
      prisma: params.prisma,
      tenantId: params.ctx.tenantId,
      role: params.ctx.role,
      permissionCodes: params.ctx.permissionCodes,
      actorId: params.ctx.userId,
      actorType: "user",
      clientId: params.clientId ?? null,
      memoryType: "session",
      key: `conv_${conversationId}_last`,
      value: {
        user: params.userMessage.slice(0, 2000),
        assistant: reply.slice(0, 4000),
        at: new Date().toISOString(),
        traceId,
      },
      sourceConversationId: conversationId,
      confidence: 0.95,
    });
    sessionWritten = true;
  } catch {
    sessionWritten = false;
  }

  const summarization = await maybeAutoSummarizeConversation({
    prisma: params.prisma,
    tenantId: params.ctx.tenantId,
    role: params.ctx.role,
    actorId: params.ctx.userId,
    conversationId,
    clientId: params.clientId ?? null,
  });

  await writeAuditLog({
    prisma: params.prisma,
    tenantId: params.ctx.tenantId,
    actorId: params.ctx.userId,
    actorType: "user",
    eventType: "chat_turn_completed",
    entityType: "conversation",
    entityId: conversationId,
    payload: {
      traceId,
      channel: params.channel,
      clientId: params.clientId ?? null,
      memoryItemsRead: {
        session: memoryBundle.session.length,
        summaries: memoryBundle.summaries.length,
        longTerm: memoryBundle.longTerm.length,
        policy: memoryBundle.policy.length,
      },
      sessionWritten,
      summarization,
    },
  });

  return {
    traceId,
    conversationId,
    reply,
    memory: {
      read: {
        session: memoryBundle.session.length,
        summaries: memoryBundle.summaries.length,
        longTerm: memoryBundle.longTerm.length,
        policy: memoryBundle.policy.length,
      },
      sessionWritten,
    },
    summarization,
  };
}

