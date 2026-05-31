import { NextResponse } from "next/server";
import { tryGetPrisma, ProOfferStatus } from "@locintertp/db";
import { isProThreadParticipant } from "@/lib/pro-messaging/participants";
import { resolveActorPartyId } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ threadId: string }> }) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const { threadId } = await ctx.params;
  const partyId = await resolveActorPartyId();

  const thread = await prisma.proMessagingThread.findUnique({
    where: { id: threadId },
    include: {
      safetyAcks: { select: { userId: true, acknowledgedAt: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 200,
        select: {
          id: true,
          senderPartyId: true,
          body: true,
          createdAt: true,
          attachments: true,
        },
      },
    },
  });

  if (!thread || !isProThreadParticipant(thread, partyId)) {
    return NextResponse.json({ error: "Fil introuvable." }, { status: 404 });
  }

  await prisma.commercialOffer.updateMany({
    where: {
      threadId,
      status: ProOfferStatus.sent,
      responseDeadlineAt: { lt: new Date() },
    },
    data: { status: ProOfferStatus.expired },
  });

  const offers = await prisma.commercialOffer.findMany({
    where: { threadId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      authorPartyId: true,
      status: true,
      amountTtcCents: true,
      durationDays: true,
      responseDeadlineAt: true,
      version: true,
      parentOfferId: true,
      devisQuoteId: true,
      devisShareToken: true,
      templateCode: true,
      paymentLinkUrl: true,
      escrowOffered: true,
      createdAt: true,
    },
  });

  const safetyAckUserIds = thread.safetyAcks.map((a) => a.userId);
  const mySafetyAck = safetyAckUserIds.includes(partyId);

  return NextResponse.json({
    partyId,
    thread: {
      id: thread.id,
      title: thread.title,
      tenantId: thread.tenantId,
      participantAId: thread.participantAId,
      participantBId: thread.participantBId,
      updatedAt: thread.updatedAt,
      safetyBannerAckAt: thread.safetyBannerAckAt,
    },
    messages: thread.messages,
    offers,
    safetyAckUserIds,
    mySafetyAck,
  });
}
