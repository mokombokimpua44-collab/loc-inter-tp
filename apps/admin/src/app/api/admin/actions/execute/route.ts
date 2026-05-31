import { executeApprovedAction } from "@locintertp/ai";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

const Body = z.object({
  tenantId: z.string().min(1),
  actionId: z.string().min(1),
});

export async function POST(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "DATABASE_URL manquant." }, { status: 503 });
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
    const out = await executeApprovedAction({
      prisma,
      tenantId: ctx.tenantId,
      executorUserId: ctx.userId,
      role: ctx.role,
      actionId: parsed.data.actionId,
    });
    return NextResponse.json({ success: true, ...out });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "execute_failed";
    const status = msg.includes("denied") ? 403 : msg.includes("not_approved") ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

