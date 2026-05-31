import { createControlledAction } from "@locintertp/ai";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

const Body = z.object({
  tenantId: z.string().min(1),
  actionType: z.string().min(1).max(120),
  payload: z.record(z.string(), z.unknown()).default({}),
  conversationId: z.string().optional().nullable(),
  clientId: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "DATABASE_URL non configuré." }, { status: 503 });
  }

  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Corps invalide." }, { status: 400 });
  }

  if (parsed.data.tenantId !== ctx.tenantId) {
    return NextResponse.json({ error: "Isolation tenant." }, { status: 403 });
  }

  try {
    const out = await createControlledAction({
      prisma,
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      role: ctx.role,
      actionType: parsed.data.actionType,
      payload: parsed.data.payload,
      conversationId: parsed.data.conversationId,
      clientId: parsed.data.clientId,
    });
    return NextResponse.json(out);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "action_failed";
    const status = msg.includes("denied") ? 403 : msg.includes("blocked") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
