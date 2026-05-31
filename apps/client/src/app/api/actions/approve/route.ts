import { approveAction } from "@locintertp/ai";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

const Body = z.object({
  tenantId: z.string().min(1),
  actionId: z.string().min(1),
  approved: z.boolean(),
  reason: z.string().optional().nullable(),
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
    await approveAction({
      prisma,
      tenantId: ctx.tenantId,
      approverUserId: ctx.userId,
      role: ctx.role,
      actionId: parsed.data.actionId,
      approved: parsed.data.approved,
      reason: parsed.data.reason,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "approve_failed";
    const status = msg.includes("denied") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
