import { readMemoryBundle } from "@locintertp/ai";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

const Body = z.object({
  tenantId: z.string().min(1),
  clientId: z.string().optional().nullable(),
  conversationId: z.string().optional().nullable(),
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
    return NextResponse.json({ error: "Isolation tenant : tenantId refusé." }, { status: 403 });
  }

  try {
    const bundle = await readMemoryBundle({
      prisma,
      tenantId: ctx.tenantId,
      role: ctx.role,
      permissionCodes: ctx.permissionCodes,
      actorId: ctx.userId,
      actorType: "user",
      clientId: parsed.data.clientId ?? undefined,
      conversationId: parsed.data.conversationId ?? undefined,
    });
    return NextResponse.json({ memory: bundle });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "read_failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
