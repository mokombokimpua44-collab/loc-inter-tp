import { NextResponse } from "next/server";
import { z } from "zod";
import { runChatTurn } from "@locintertp/ai";
import { Channel, tryGetPrisma } from "@locintertp/db";
import { createClient } from "@/lib/supabase/server";
import { canAccessOps } from "@/lib/ops-access";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(16_000),
  clientId: z.string().optional().nullable(),
  context: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json(
      { error: "Plateforme IA indisponible (DATABASE_URL)." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const allowed = await canAccessOps(supabase);
  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Format invalide." }, { status: 400 });
  }

  const out = await runChatTurn({
    prisma,
    ctx,
    conversationId: parsed.data.conversationId ?? null,
    channel: Channel.admin,
    clientId: parsed.data.clientId ?? null,
    userMessage: parsed.data.message,
    uiContext: parsed.data.context ?? null,
    systemPreamble: [
      "Tu es l’assistant opérationnel interne de LOCINTER.TP (équipe uniquement).",
      "Style : professionnel, concis, en français.",
      "Pour tout envoi externe sensible (devis final, facturation, suppression), indique qu’une validation humaine est requise.",
      "Si tu manques d’informations, pose des questions ciblées.",
      "Aucune fuite inter-tenants/inter-clients: tu ne dois utiliser que la mémoire fournie.",
    ],
    temperature: 0.2,
    maxTokens: 4096,
  });

  return NextResponse.json({
    success: true,
    traceId: out.traceId,
    conversationId: out.conversationId,
    reply: out.reply,
    memory: out.memory,
    summarization: out.summarization,
  });
}
