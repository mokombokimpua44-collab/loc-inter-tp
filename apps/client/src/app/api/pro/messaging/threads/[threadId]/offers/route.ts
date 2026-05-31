import { NextResponse } from "next/server";
import { z } from "zod";
import { tryGetPrisma, ProNotificationKind } from "@locintertp/db";
import {
  isProThreadParticipant,
  otherParticipantId,
} from "@/lib/pro-messaging/participants";
import { nextProRetentionExpiresAt } from "@/lib/pro-messaging/retention";
import { stubProMessagingEmail } from "@/lib/pro-messaging/email-stub";
import { resolveActorPartyId } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

const BodySchema = z.object({
  amountTtcCents: z.number().int().min(100).max(50_000_000),
  durationDays: z.number().int().min(1).max(3650),
  responseDeadlineHours: z.number().int().min(1).max(720).optional(),
  parentOfferId: z.string().optional(),
  templateCode: z
    .enum(["btp_location_simple", "ao_lot", "sous_traitance", "custom"])
    .optional(),
  escrowOffered: z.boolean().optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ threadId: string }> }) {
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

  const acked = await prisma.proMessagingSafetyAck.findUnique({
    where: {
      threadId_userId: { threadId, userId: partyId },
    },
  });
  if (!acked) {
    return NextResponse.json(
      {
        error:
          "Vous devez confirmer la consigne de sécurité avant d’envoyer une offre.",
      },
      { status: 403 }
    );
  }

  const json = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Offre invalide." }, { status: 422 });
  }

  const hours = parsed.data.responseDeadlineHours ?? 72;
  const responseDeadlineAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  const retentionExpiresAt = nextProRetentionExpiresAt();

  let version = 1;
  let parentOfferId: string | null = null;

  if (parsed.data.parentOfferId) {
    const parent = await prisma.commercialOffer.findFirst({
      where: {
        id: parsed.data.parentOfferId,
        threadId,
        status: "sent",
      },
    });
    if (!parent) {
      return NextResponse.json(
        { error: "Offre parente introuvable ou déjà close." },
        { status: 422 }
      );
    }
    if (parent.authorPartyId === partyId) {
      return NextResponse.json(
        { error: "Seul votre interlocuteur peut contre-offrir sur cette proposition." },
        { status: 422 }
      );
    }
    parentOfferId = parent.id;
    version = parent.version + 1;
    await prisma.commercialOffer.update({
      where: { id: parent.id },
      data: { status: "countered" },
    });
  }

  const offer = await prisma.commercialOffer.create({
    data: {
      threadId,
      authorPartyId: partyId,
      status: "sent",
      amountTtcCents: parsed.data.amountTtcCents,
      durationDays: parsed.data.durationDays,
      responseDeadlineAt,
      version,
      parentOfferId,
      templateCode: parsed.data.templateCode ?? null,
      escrowOffered: parsed.data.escrowOffered ?? false,
      retentionExpiresAt,
    },
    select: {
      id: true,
      status: true,
      amountTtcCents: true,
      durationDays: true,
      responseDeadlineAt: true,
      version: true,
      parentOfferId: true,
      templateCode: true,
      escrowOffered: true,
      createdAt: true,
    },
  });

  await prisma.proMessagingThread.update({
    where: { id: threadId },
    data: { retentionExpiresAt, updatedAt: new Date() },
  });

  const other = otherParticipantId(thread, partyId);
  if (other) {
    await prisma.proNotification.create({
      data: {
        threadId,
        recipientPartyId: other,
        kind: ProNotificationKind.offer_sent,
        title: "Nouvelle offre (messagerie pro)",
        body: `Montant TTC : ${(offer.amountTtcCents / 100).toFixed(2)} € — ${offer.durationDays} jour(s).`,
        retentionExpiresAt,
        payload: { offer_id: offer.id },
      },
    });
    stubProMessagingEmail({
      toPartyId: other,
      subject: `LOC INTER TP — nouvelle offre sur « ${thread.title} »`,
      text: `Une offre structurée a été proposée sur votre fil professionnel.`,
    });
  }

  return NextResponse.json({ offer });
}
