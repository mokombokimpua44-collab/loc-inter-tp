import { hasPermission } from "@locintertp/auth";
import { tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "DATABASE_URL manquant." }, { status: 503 });
  }

  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const allowed =
    hasPermission(ctx.role, "audit:read") || hasPermission(ctx.role, "actions:approve");
  if (!allowed) {
    return NextResponse.json({ error: "Accès console IA refusé." }, { status: 403 });
  }

  const [pendingActions, memorySummaries, recentAudit] = await Promise.all([
    prisma.aiAction.findMany({
      where: {
        tenantId: ctx.tenantId,
        status: { in: ["pending", "needs_approval", "approved"] },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.memoryItem.findMany({
      where: { tenantId: ctx.tenantId, memoryType: "summary", active: true },
      orderBy: { updatedAt: "desc" },
      take: 25,
    }),
    prisma.auditLog.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({
    tenantId: ctx.tenantId,
    role: ctx.role,
    pendingActions,
    memorySummaries,
    recentAudit,
  });
}
