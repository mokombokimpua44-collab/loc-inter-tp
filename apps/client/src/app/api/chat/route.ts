import { runChatTurn } from "@locintertp/ai";
import { Channel, tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(16_000),
  channel: z.enum(["client", "admin", "web", "browser"]),
  clientId: z.string().optional().nullable(),
  context: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json(
      { success: false, error: "DATABASE_URL non configuré." },
      { status: 503 }
    );
  }

  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json({ success: false, error: "Non autorisé." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Corps invalide." }, { status: 400 });
  }

  const channel = parsed.data.channel as Channel;
  const out = await runChatTurn({
    prisma,
    ctx,
    conversationId: parsed.data.conversationId ?? null,
    channel,
    clientId: parsed.data.clientId ?? null,
    userMessage: parsed.data.message,
    uiContext: parsed.data.context ?? null,
    systemPreamble: [
      "Tu es l’assistant opérationnel interne LOCINTER.TP.",
      "Réponds en français, clair et professionnel.",
      "Aucune fuite inter-tenants/inter-clients: tu ne dois utiliser que la mémoire fournie.",
    ],
    temperature: 0.2,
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
