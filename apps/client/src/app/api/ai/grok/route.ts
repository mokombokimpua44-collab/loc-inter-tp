import { NextResponse } from "next/server";
import { z } from "zod";
import { runGrokXaiAgent } from "@/lib/ai/grok-xai-agent";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(32_000),
      })
    )
    .min(1)
    .max(40),
});

/**
 * POST /api/ai/grok — Grok (xAI) + raisonnement + outils (web, expression numérique, Supabase).
 */
export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Corps invalide." },
      { status: 400 }
    );
  }

  const msgs = parsed.data.messages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  try {
    const out = await runGrokXaiAgent(msgs);
    return NextResponse.json({
      success: true,
      reply: out.reply,
      toolsUsed: out.toolsUsed,
      toolRounds: out.rawToolRounds,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur agent Grok.";
    return NextResponse.json({ success: false, error: msg }, { status: 502 });
  }
}
