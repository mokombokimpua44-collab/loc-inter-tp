import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages/messages";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  detectMandatoryHumanTopics,
  detectPromptInjection,
  sanitizeConversationMessages,
} from "@/lib/ai/assistant-guardrails";
import { runLocintertpAgent } from "@/lib/ai/assistant-runner";
import { buildChatBusinessContext } from "@/lib/ai/chat-context";
import { chatRateLimit, getRequesterKey } from "@/lib/ai/chat-rate-limit";
import { buildLocintertpChatSystemPrompt } from "@/lib/ai/chat-system-prompt";
import { hashRequesterKey, logAssistantEvent } from "@/lib/ai/assistant-logger";
import type { ToolTraceEntry } from "@/lib/ai/assistant-tools";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import {
  createServiceSupabase,
  fetchClientMemoryContext,
  persistAiExchange,
} from "@locintertp/shared";

export const runtime = "nodejs";
export const maxDuration = 60;

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(8000),
      })
    )
    .min(1)
    .max(22),
  sessionId: z.string().uuid().optional(),
  /** Mémoire client long terme (CRM) — optionnel, isolation serveur */
  businessClientId: z.string().uuid().optional(),
});

function sseData(obj: Record<string, unknown>): Uint8Array {
  const line = `data: ${JSON.stringify(obj)}\n\n`;
  return new TextEncoder().encode(line);
}

function chunkTextStream(
  controller: ReadableStreamDefaultController<Uint8Array>,
  text: string,
  chunkSize: number
) {
  for (let i = 0; i < text.length; i += chunkSize) {
    controller.enqueue(sseData({ t: text.slice(i, i + chunkSize) }));
  }
}

function createChatSseResponse(params: {
  text: string;
  trace: ToolTraceEntry[];
  correlationId: string;
}): Response {
  const readable = new ReadableStream<Uint8Array>({
    start(controller) {
      try {
        controller.enqueue(
          sseData({
            trace: params.trace,
            correlationId: params.correlationId,
          })
        );
        chunkTextStream(controller, params.text, 72);
        controller.enqueue(sseData({ done: true }));
      } catch (e) {
        controller.enqueue(
          sseData({
            error: e instanceof Error ? e.message : "stream_error",
          })
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(req: Request) {
  const requesterKey = getRequesterKey(req);
  const requesterHash = hashRequesterKey(requesterKey);
  const limited = chatRateLimit(`chat:${requesterKey}`, 24, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      {
        error: "Trop de messages. Réessayez dans un instant.",
        retryAfter: limited.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 30) } }
    );
  }

  const rawLen = req.headers.get("content-length");
  if (rawLen && Number(rawLen) > 120_000) {
    return NextResponse.json({ error: "Requête trop volumineuse." }, { status: 413 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Assistant indisponible (configuration serveur)." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Format de conversation invalide." },
      { status: 400 }
    );
  }

  const tenant = await getCurrentTenant();
  const correlationId = parsed.data.sessionId ?? randomUUID();

  const sanitized = sanitizeConversationMessages(parsed.data.messages);
  const lastUser = [...sanitized].reverse().find((m) => m.role === "user");
  if (!lastUser) {
    return NextResponse.json({ error: "Message utilisateur requis." }, { status: 400 });
  }

  if (detectPromptInjection(lastUser.content)) {
    await logAssistantEvent({
      tenantId: tenant.id,
      correlationId,
      requesterHash,
      eventType: "error",
      summary: "guardrail_prompt_injection",
      metadata: { content_length: lastUser.content.length },
    });
    return createChatSseResponse({
      text:
        "Je ne peux pas traiter ce type de message. Posez une question sur la location de matériel en Vendée, ou contactez-nous par téléphone ou via la page Contact.",
      trace: [],
      correlationId,
    });
  }

  if (detectMandatoryHumanTopics(lastUser.content)) {
    await logAssistantEvent({
      tenantId: tenant.id,
      correlationId,
      requesterHash,
      eventType: "escalation",
      summary: "guardrail_sensitive_topic",
      metadata: { content_length: lastUser.content.length },
    });
    return createChatSseResponse({
      text:
        "Pour ce sujet, un conseiller LOCINTER.TP doit prendre en charge votre demande personnellement.\n[[HANDOFF]]",
      trace: [],
      correlationId,
    });
  }

  let businessContext: string;
  try {
    businessContext = await buildChatBusinessContext(tenant.id);
  } catch (e) {
    console.error("chat context", e);
    businessContext =
      "Contexte catalogue partiellement indisponible. Utilise les outils search_catalogue / get_tool_detail et n'invente pas de données.";
  }

  if (parsed.data.businessClientId) {
    const admin = createServiceSupabase();
    if (admin) {
      try {
        const mem = await fetchClientMemoryContext({
          admin,
          tenantId: tenant.id,
          businessClientId: parsed.data.businessClientId,
        });
        if (mem) {
          businessContext = `${businessContext}\n\n${mem}`;
        }
      } catch (memErr) {
        console.warn("client memory context", memErr);
      }
    }
  }

  const system = buildLocintertpChatSystemPrompt(businessContext);
  const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-20241022";

  const conversation: MessageParam[] = sanitized.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const anthropic = new Anthropic({ apiKey });

  let result: Awaited<ReturnType<typeof runLocintertpAgent>>;
  try {
    result = await runLocintertpAgent({
      anthropic,
      model,
      system,
      conversation,
      tenantId: tenant.id,
      correlationId,
      requesterHash,
    });
  } catch (err) {
    console.error("assistant agent", err);
    await logAssistantEvent({
      tenantId: tenant.id,
      correlationId,
      requesterHash,
      eventType: "error",
      summary: err instanceof Error ? err.message : "agent_failure",
      metadata: { stack: err instanceof Error ? err.message : String(err) },
    });
    return NextResponse.json(
      { error: "L’assistant n’a pas pu traiter la demande. Réessayez ou contactez-nous." },
      { status: 503 }
    );
  }

  if (/\[\[HANDOFF\]\]/.test(result.text)) {
    await logAssistantEvent({
      tenantId: tenant.id,
      correlationId,
      requesterHash,
      eventType: "escalation",
      summary: "Réponse avec marqueur transfert humain",
      metadata: { trace: result.trace },
    });
  }

  const memAdmin = createServiceSupabase();
  if (memAdmin) {
    try {
      await persistAiExchange({
        admin: memAdmin,
        tenantId: tenant.id,
        conversationId: correlationId,
        mode: "client",
        userContent: lastUser.content,
        assistantContent: result.text,
        businessClientId: parsed.data.businessClientId ?? null,
      });
    } catch (persistErr) {
      console.warn("[chat] persist memory", persistErr);
    }
  }

  return createChatSseResponse({
    text: result.text,
    trace: result.trace,
    correlationId,
  });
}
