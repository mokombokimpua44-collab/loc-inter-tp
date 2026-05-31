import { writeMemoryItem } from "@locintertp/ai";
import { MemoryType, tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

const Body = z.object({
  tenantId: z.string().min(1),
  clientId: z.string().optional().nullable(),
  memoryType: z.enum(["session", "summary", "long_term", "policy"]),
  key: z.string().min(1).max(120),
  value: z.record(z.string(), z.unknown()),
  sourceConversationId: z.string().optional().nullable(),
  confidence: z.number().min(0).max(1).optional(),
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
    const result = await writeMemoryItem({
      prisma,
      tenantId: ctx.tenantId,
      role: ctx.role,
      permissionCodes: ctx.permissionCodes,
      actorId: ctx.userId,
      actorType: "user",
      clientId: parsed.data.clientId ?? null,
      memoryType: parsed.data.memoryType as MemoryType,
      key: parsed.data.key,
      value: parsed.data.value as Record<string, unknown>,
      sourceConversationId: parsed.data.sourceConversationId ?? null,
      confidence: parsed.data.confidence,
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "write_failed";
    const status =
      msg === "memory_write_denied" ? 403 : msg === "memory_value_too_large" ? 413 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
