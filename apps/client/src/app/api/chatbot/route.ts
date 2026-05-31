import { runChatTurn } from "@locintertp/ai";
import { Channel, Role, tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { chatRateLimit, getRequesterKey } from "@/lib/ai/chat-rate-limit";
import {
  allowPublicChatDemo,
  publicChatDemoResponse,
} from "@/lib/ai/public-chat-demo-response";
import { resolvePublicChatContext } from "@/lib/platform/resolve-public-chat";

export const runtime = "nodejs";
export const maxDuration = 60;

const PostBody = z.object({
  conversationId: z.string().min(1).optional(),
  message: z.string().min(1).max(16_000),
  context: z.record(z.string(), z.unknown()).optional(),
});

/**
 * GET /api/chatbot — diagnostic debug (aucune clé exposée, uniquement des booléens).
 * Point d’arrêt DevTools : ligne du `payload` dans `buildChatbotDebugPayload`.
 */
function buildChatbotDebugPayload() {
  const payload = {
    ok: true as const,
    anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    supabaseConfigured:
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()),
    databaseConfigured: Boolean(process.env.DATABASE_URL?.trim()),
  };
  return payload;
}

export async function GET() {
  const body = buildChatbotDebugPayload();
  return NextResponse.json(body, { status: 200 });
}

/** POST /api/chatbot — même contrat JSON que POST /api/public/chat (widget minimal). */
export async function POST(req: Request) {
  const requesterKey = getRequesterKey(req);
  const limited = chatRateLimit(`chatbot:${requesterKey}`, 30, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      {
        success: false,
        error: "Trop de requêtes. Réessayez dans un instant.",
        retryAfterSec: limited.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 30) } }
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "JSON invalide." }, { status: 400 });
  }

  const parsed = PostBody.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Corps invalide." }, { status: 400 });
  }

  const prisma = tryGetPrisma();
  const resolution = await resolvePublicChatContext();

  if (allowPublicChatDemo() && (!prisma || !resolution)) {
    return publicChatDemoResponse({
      conversationId: parsed.data.conversationId,
      message: parsed.data.message,
    });
  }

  if (!prisma) {
    return NextResponse.json(
      { success: false, error: "Plateforme IA indisponible (DATABASE_URL)." },
      { status: 503 }
    );
  }

  if (!resolution) {
    return NextResponse.json(
      { success: false, error: "Tenant introuvable (configuration Prisma)." },
      { status: 503 }
    );
  }

  const tenantId = resolution.prismaTenantId;
  const clientId = resolution.prismaClientId;
  const anonId = `anon:${requesterKey}`;

  const out = await runChatTurn({
    prisma,
    ctx: {
      tenantId,
      publicTenantId: resolution.slug,
      userId: resolution.supabaseUserId ?? anonId,
      role: Role.client_user,
      permissionCodes: [],
    },
    conversationId: parsed.data.conversationId ?? null,
    channel: Channel.client,
    clientId,
    userMessage: parsed.data.message,
    uiContext: { ...(parsed.data.context ?? {}), source: "chat_widget" },
    systemPreamble: [
      "Tu es l’assistant commercial LOCINTER.TP (location matériel BTP / Vendée).",
      "Réponds en français, ton professionnel et clair.",
      "Pas d’invention de prix : utilise le contexte ou propose le catalogue / un conseiller.",
      "Aucune fuite inter-tenants/inter-clients: tu ne dois utiliser que la mémoire fournie.",
    ],
    temperature: 0.25,
  });

  return NextResponse.json({
    success: true,
    traceId: out.traceId,
    conversationId: out.conversationId,
    clientId,
    reply: out.reply,
    memory: out.memory,
    summarization: out.summarization,
  });
}
