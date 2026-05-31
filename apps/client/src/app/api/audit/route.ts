import { hasPermission } from "@locintertp/auth";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "DATABASE_URL non configuré." }, { status: 503 });
  }

  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  if (!hasPermission(ctx.role, "audit:read")) {
    return NextResponse.json({ error: "Lecture audit refusée." }, { status: 403 });
  }

  const url = new URL(req.url);
  const take = Math.min(Number(url.searchParams.get("limit") ?? "50"), 200);

  const rows = await prisma.auditLog.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: { createdAt: "desc" },
    take,
  });

  return NextResponse.json({ items: rows });
}
