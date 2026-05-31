import { ActorType, Prisma, tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { chatRateLimit, getRequesterKey } from "@/lib/ai/chat-rate-limit";
import { resolvePublicChatContext } from "@/lib/platform/resolve-public-chat";

export const runtime = "nodejs";
export const maxDuration = 10;

const Body = z.object({
  eventType: z.enum([
    "chat_open",
    "chat_message_sent",
    "chat_handoff_click",
    "chat_qualified",
    "chat_demo_thread_pick",
  ]),
  conversationId: z.string().min(1).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const requesterKey = getRequesterKey(req);
  const limited = chatRateLimit(`telemetry_chat:${requesterKey}`, 120, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, error: "Trop de requêtes.", retryAfterSec: limited.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 30) } }
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Corps invalide." }, { status: 400 });
  }

  const prisma = tryGetPrisma();
  const resolution = await resolvePublicChatContext();
  if (!prisma || !resolution) {
    // En démo/dev sans Prisma, on ne bloque pas le front.
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const tenantId = resolution.prismaTenantId;
  const anonId = `anon:${requesterKey}`;

  try {
    await prisma.auditLog.create({
      data: {
        tenantId,
        actorType: ActorType.system,
        actorId: resolution.supabaseUserId ?? anonId,
        eventType: parsed.data.eventType,
        entityType: "chat_widget",
        entityId: parsed.data.conversationId ?? null,
        payload: (parsed.data.payload ?? {}) as Prisma.InputJsonValue,
      },
    });
  } catch {
    // Telemetry must never break chat UX.
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}

