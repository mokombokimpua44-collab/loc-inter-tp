import { NextResponse } from "next/server";
import { z } from "zod";
import { tryGetPrisma } from "@locintertp/db";
import { resolveActorPartyId } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

export async function GET() {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const partyId = await resolveActorPartyId();

  const notifications = await prisma.proNotification.findMany({
    where: { recipientPartyId: partyId },
    orderBy: { createdAt: "desc" },
    take: 80,
    select: {
      id: true,
      threadId: true,
      kind: true,
      title: true,
      body: true,
      readAt: true,
      createdAt: true,
      payload: true,
    },
  });

  return NextResponse.json({ notifications });
}

const PatchSchema = z.object({
  notificationIds: z.array(z.string()).min(1).max(100),
});

export async function PATCH(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const partyId = await resolveActorPartyId();

  const json = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Corps invalide." }, { status: 422 });
  }

  const result = await prisma.proNotification.updateMany({
    where: {
      id: { in: parsed.data.notificationIds },
      recipientPartyId: partyId,
    },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true, updated: result.count });
}
