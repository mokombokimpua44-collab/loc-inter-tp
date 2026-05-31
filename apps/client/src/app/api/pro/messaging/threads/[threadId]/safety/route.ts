import { NextResponse } from "next/server";
import { tryGetPrisma } from "@locintertp/db";
import { isProThreadParticipant } from "@/lib/pro-messaging/participants";
import { addRetentionMonths } from "@/lib/pro-messaging/retention";
import { resolveActorPartyId } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

export async function POST(_req: Request, ctx: { params: Promise<{ threadId: string }> }) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const { threadId } = await ctx.params;
  const partyId = await resolveActorPartyId();

  const thread = await prisma.proMessagingThread.findUnique({
    where: { id: threadId },
  });
  if (!thread || !isProThreadParticipant(thread, partyId)) {
    return NextResponse.json({ error: "Fil introuvable." }, { status: 404 });
  }

  const now = new Date();
  const retention = addRetentionMonths(now);

  await prisma.proMessagingSafetyAck.upsert({
    where: {
      threadId_userId: { threadId, userId: partyId },
    },
    create: { threadId, userId: partyId },
    update: {},
  });
  await prisma.proMessagingThread.update({
    where: { id: threadId },
    data: { safetyBannerAckAt: now, retentionExpiresAt: retention },
  });

  return NextResponse.json({ ok: true });
}
