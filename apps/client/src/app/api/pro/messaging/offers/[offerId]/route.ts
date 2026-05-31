import { NextResponse } from "next/server";
import { z } from "zod";
import { tryGetPrisma, ProNotificationKind, ProOfferStatus } from "@locintertp/db";
import {
  isProThreadParticipant,
  otherParticipantId,
} from "@/lib/pro-messaging/participants";
import { nextProRetentionExpiresAt } from "@/lib/pro-messaging/retention";
import { tryCreatePublicDevisFromOffer } from "@/lib/pro-messaging/create-devis-from-offer";
import { getSiteUrl } from "@/lib/site-url";
import { stubProMessagingEmail } from "@/lib/pro-messaging/email-stub";
import { resolveActorPartyId } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

const PatchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline") }),
]);

export async function PATCH(req: Request, ctx: { params: Promise<{ offerId: string }> }) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const { offerId } = await ctx.params;
  const partyId = await resolveActorPartyId();

  const json = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Action invalide." }, { status: 422 });
  }

  const offer = await prisma.commercialOffer.findUnique({
    where: { id: offerId },
    include: { thread: true },
  });
  if (!offer || !isProThreadParticipant(offer.thread, partyId)) {
    return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });
  }

  if (offer.authorPartyId === partyId) {
    return NextResponse.json(
      { error: "Vous ne pouvez pas répondre à votre propre offre." },
      { status: 403 }
    );
  }

  if (offer.status !== ProOfferStatus.sent && offer.status !== ProOfferStatus.countered) {
    return NextResponse.json({ error: "Cette offre n’est plus modifiable." }, { status: 409 });
  }

  if (offer.responseDeadlineAt < new Date()) {
    await prisma.commercialOffer.update({
      where: { id: offerId },
      data: { status: ProOfferStatus.expired },
    });
    return NextResponse.json({ error: "Offre expirée." }, { status: 409 });
  }

  const retentionExpiresAt = nextProRetentionExpiresAt();

  if (parsed.data.action === "decline") {
    if (offer.status !== ProOfferStatus.sent && offer.status !== ProOfferStatus.countered) {
      return NextResponse.json({ error: "Offre non déclinable." }, { status: 409 });
    }
    await prisma.commercialOffer.update({
      where: { id: offerId },
      data: { status: ProOfferStatus.declined, updatedAt: new Date() },
    });
    await prisma.proMessagingThread.update({
      where: { id: offer.threadId },
      data: { retentionExpiresAt, updatedAt: new Date() },
    });
    const author = offer.authorPartyId;
    await prisma.proNotification.create({
      data: {
        threadId: offer.threadId,
        recipientPartyId: author,
        kind: ProNotificationKind.offer_declined,
        title: "Offre déclinée",
        body: "Votre interlocuteur a décliné l’offre.",
        retentionExpiresAt,
        payload: { offer_id: offerId },
      },
    });
    stubProMessagingEmail({
      toPartyId: author,
      subject: "LOC INTER TP — offre déclinée",
      text: `L’offre sur « ${offer.thread.title} » a été déclinée.`,
    });
    return NextResponse.json({ offer: { id: offerId, status: "declined" } });
  }

  const title = `Devis — ${offer.thread.title}`;
  const siteUrl = getSiteUrl();
  const devis = await tryCreatePublicDevisFromOffer({
    tenantId: offer.thread.tenantId,
    title,
    amountTtcCents: offer.amountTtcCents,
    durationDays: offer.durationDays,
    threadId: offer.threadId,
    offerId,
    siteUrl,
  });

  if (!devis) {
    await prisma.commercialOffer.update({
      where: { id: offerId },
      data: { status: ProOfferStatus.accepted, updatedAt: new Date() },
    });
    await prisma.proMessagingMessage.create({
      data: {
        threadId: offer.threadId,
        senderPartyId: partyId,
        body:
          "Offre acceptée. La génération du devis PDF a échoué (configuration Supabase / clé service). Contactez le support ou réessayez plus tard.",
        retentionExpiresAt,
        attachments: [],
      },
    });
    await prisma.proMessagingThread.update({
      where: { id: offer.threadId },
      data: { retentionExpiresAt, updatedAt: new Date() },
    });
    const author = offer.authorPartyId;
    await prisma.proNotification.create({
      data: {
        threadId: offer.threadId,
        recipientPartyId: author,
        kind: ProNotificationKind.offer_accepted,
        title: "Offre acceptée (devis à finaliser)",
        body: "L’offre est acceptée mais le PDF n’a pas pu être généré automatiquement.",
        retentionExpiresAt,
        payload: { offer_id: offerId },
      },
    });
    return NextResponse.json({
      offer: { id: offerId, status: "accepted" },
      devis: null,
      warning:
        "Devis PDF non créé : vérifiez SUPABASE_SERVICE_ROLE_KEY et la table public.quotes.",
    });
  }

  const site = siteUrl.replace(/\/$/, "");
  const paymentLinkUrl = `${site}/api/payments?offer=${encodeURIComponent(offerId)}&stub=checkout`;

  await prisma.$transaction([
    prisma.commercialOffer.updateMany({
      where: {
        threadId: offer.threadId,
        id: { not: offer.id },
        status: { in: [ProOfferStatus.sent, ProOfferStatus.countered, ProOfferStatus.draft] },
      },
      data: { status: ProOfferStatus.expired },
    }),
    prisma.commercialOffer.update({
      where: { id: offer.id },
      data: {
        status: ProOfferStatus.devis_generated,
        devisQuoteId: devis.quoteId,
        devisShareToken: devis.shareToken,
        paymentLinkUrl,
        updatedAt: new Date(),
      },
    }),
    prisma.proMessagingThread.update({
      where: { id: offer.threadId },
      data: { retentionExpiresAt, updatedAt: new Date() },
    }),
  ]);

  await prisma.proMessagingMessage.create({
    data: {
      threadId: offer.threadId,
      senderPartyId: partyId,
      body: `Offre acceptée — devis généré. Lien public : ${devis.publicUrl}`,
      retentionExpiresAt,
      attachments: [],
    },
  });

  const author = offer.authorPartyId;
  await prisma.proNotification.create({
    data: {
      threadId: offer.threadId,
      recipientPartyId: author,
      kind: ProNotificationKind.offer_accepted,
      title: "Offre acceptée — devis disponible",
      body: `PDF : ${devis.pdfUrl}`,
      retentionExpiresAt,
      payload: {
        offer_id: offerId,
        quote_id: devis.quoteId,
        public_url: devis.publicUrl,
      },
    },
  });
  stubProMessagingEmail({
    toPartyId: author,
    subject: "LOC INTER TP — offre acceptée, devis généré",
    text: `Un devis PDF est disponible : ${devis.publicUrl}`,
  });

  const other = otherParticipantId(offer.thread, author);
  if (other && other !== author) {
    stubProMessagingEmail({
      toPartyId: other,
      subject: "LOC INTER TP — devis suite à offre acceptée",
      text: `Devis : ${devis.publicUrl}`,
    });
  }

  return NextResponse.json({
    offer: {
      id: offerId,
      status: "devis_generated",
      devisQuoteId: devis.quoteId,
      devisShareToken: devis.shareToken,
      paymentLinkUrl,
    },
    devis,
  });
}
