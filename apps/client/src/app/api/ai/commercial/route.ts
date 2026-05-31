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
import { buildCommercialRagContext } from "@/lib/ai/commercial-rag-context";
import { buildCommercialSystemPrompt } from "@/lib/ai/commercial-system-prompt";
import {
  splitCommercialResponse,
  streamingCommercialVisiblePrefix,
} from "@/lib/ai/commercial-ui";
import { chatRateLimit, getRequesterKey } from "@/lib/ai/chat-rate-limit";
import { hashRequesterKey, logAssistantEvent } from "@/lib/ai/assistant-logger";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";
import { createServiceSupabase, persistCommercialTurn } from "@locintertp/shared";

export const runtime = "nodejs";
export const maxDuration = 120;

const COMMERCIAL_MODEL =
  process.env.ANTHROPIC_COMMERCIAL_MODEL ?? "claude-sonnet-4-20250514";

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(12_000),
      })
    )
    .min(1)
    .max(26),
  conversationId: z.string().uuid().optional(),
});

function sseData(obj: Record<string, unknown>): Uint8Array {
  const line = `data: ${JSON.stringify(obj)}\n\n`;
  return new TextEncoder().encode(line);
}

function friendlyCommercialError(e: unknown): string {
  const msg = e instanceof Error ? e.message.toLowerCase() : "";
  if (msg.includes("429") || msg.includes("rate_limit")) {
    return "Trop de demandes vers l’IA. Patientez une minute et réessayez.";
  }
  if (
    msg.includes("529") ||
    msg.includes("overloaded") ||
    msg.includes("503")
  ) {
    return "Le service IA est saturé. Réessayez dans quelques instants.";
  }
  return "L’agent commercial est temporairement indisponible. Réessayez ou contactez le support.";
}

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const tenant = await getCurrentTenant();
  const admin = createServiceSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  }

  const url = new URL(req.url);
  const cid = url.searchParams.get("conversationId");

  if (cid) {
    const { data: conv, error: cErr } = await admin
      .from("ai_conversations")
      .select("id, tenant_id, created_by, mode")
      .eq("id", cid)
      .maybeSingle();
    if (
      cErr ||
      !conv ||
      conv.tenant_id !== tenant.id ||
      conv.created_by !== user.id ||
      conv.mode !== "commercial"
    ) {
      return NextResponse.json({ error: "Conversation introuvable." }, { status: 404 });
    }
    const { data: msgs } = await admin
      .from("ai_conversation_messages")
      .select("id, role, content, metadata, created_at")
      .eq("conversation_id", cid)
      .order("created_at", { ascending: true });
    return NextResponse.json({ conversationId: cid, messages: msgs ?? [] });
  }

  const { data: last } = await admin
    .from("ai_conversations")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("created_by", user.id)
    .eq("mode", "commercial")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!last?.id) {
    return NextResponse.json({ conversationId: null, messages: [] });
  }

  const { data: msgs } = await admin
    .from("ai_conversation_messages")
    .select("id, role, content, metadata, created_at")
    .eq("conversation_id", last.id)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    conversationId: last.id,
    messages: msgs ?? [],
  });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const requesterKey = getRequesterKey(req);
  const requesterHash = hashRequesterKey(requesterKey);
  const limited = chatRateLimit(`commercial:${user.id}`, 20, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      {
        error: "Trop de messages. Réessayez dans un instant.",
        retryAfter: limited.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 30) } }
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Agent indisponible (configuration serveur)." },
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
    return NextResponse.json({ error: "Format de conversation invalide." }, { status: 400 });
  }

  const tenant = await getCurrentTenant();
  const correlationId = parsed.data.conversationId ?? randomUUID();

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
      summary: "commercial_guardrail_prompt_injection",
      metadata: {},
    });
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(sseData({ correlationId }));
        const text =
          "Je ne peux pas traiter ce type de message. Posez une question sur vos locations, le catalogue ou votre chiffre d’affaires.";
        controller.enqueue(sseData({ t: text }));
        controller.enqueue(sseData({ done: true, ui: null }));
        controller.close();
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

  if (detectMandatoryHumanTopics(lastUser.content)) {
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(sseData({ correlationId }));
        const text =
          "Pour ce sujet sensible, un conseiller LOCINTER.TP doit prendre le relais. Utilisez la page Contact ou le numéro affiché sur le site.\n[[HANDOFF]]";
        controller.enqueue(sseData({ t: text }));
        controller.enqueue(sseData({ done: true, ui: null }));
        controller.close();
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

  const admin = createServiceSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  }

  let ragContext: string;
  try {
    ragContext = await buildCommercialRagContext({
      admin,
      tenantId: tenant.id,
      userId: user.id,
    });
  } catch (e) {
    console.error("commercial rag", e);
    ragContext =
      "Contexte partiellement indisponible. Réponds prudemment et n’invente pas de chiffres.";
  }

  const system = buildCommercialSystemPrompt(ragContext);
  const conversation: MessageParam[] = sanitized.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const anthropic = new Anthropic({ apiKey });

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(sseData({ correlationId }));
      let fullText = "";
      let sentVisibleLen = 0;
      try {
        const stream = anthropic.messages.stream({
          model: COMMERCIAL_MODEL,
          max_tokens: 8192,
          temperature: 0.25,
          system,
          messages: conversation,
        });

        for await (const event of stream) {
          if (event.type === "content_block_delta") {
            const d = event.delta;
            if (d.type === "text_delta" && d.text) {
              fullText += d.text;
              const visible = streamingCommercialVisiblePrefix(fullText);
              if (visible.length > sentVisibleLen) {
                controller.enqueue(
                  sseData({ t: visible.slice(sentVisibleLen) })
                );
                sentVisibleLen = visible.length;
              }
            }
          }
        }

        const { displayText, ui } = splitCommercialResponse(fullText);

        try {
          await persistCommercialTurn({
            admin,
            tenantId: tenant.id,
            conversationId: correlationId,
            userId: user.id,
            userContent: lastUser.content,
            assistantContent: displayText || fullText.trimEnd(),
            assistantMetadata: { ui: ui ?? null },
          });
        } catch (persistErr) {
          console.warn("[commercial] persist", persistErr);
        }

        controller.enqueue(sseData({ done: true, ui: ui ?? null }));
      } catch (err) {
        console.error("commercial stream", err);
        const msg = friendlyCommercialError(err);
        controller.enqueue(sseData({ t: `\n\n${msg}` }));
        controller.enqueue(sseData({ done: true, ui: null, error: msg }));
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
