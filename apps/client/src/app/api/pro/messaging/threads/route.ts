import { NextResponse } from "next/server";
import { z } from "zod";
import { tryGetPrisma, ProNotificationKind } from "@locintertp/db";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { DEMO_PARTY_BTP, DEMO_PARTY_LOUEUR, resolveProPartyId } from "@/lib/pro-messaging/party";
import { normalizeParticipantPair } from "@/lib/pro-messaging/participants";
import { addRetentionMonths } from "@/lib/pro-messaging/retention";

export const runtime = "nodejs";

const createSchema = z.object({
  title: z.string().min(2).max(200),
  peerPartyId: z.string().min(3).max(128).optional(),
});

export async function GET() {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const partyId = await resolveProPartyId();
  const threads = await prisma.proMessagingThread.findMany({
    where: {
      OR: [{ participantAId: partyId }, { participantBId: partyId }],
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      tenantId: true,
      updatedAt: true,
      participantAId: true,
      participantBId: true,
      messages: { take: 1, orderBy: { createdAt: "desc" }, select: { body: true, createdAt: true } },
      safetyAcks: { where: { userId: partyId }, take: 1, select: { id: true } },
      _count: { select: { messages: true, offers: true } },
    },
  });
  return NextResponse.json({ partyId, threads });
}

export async function POST(req: Request) {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Base indisponible." }, { status: 503 });
  }
  const partyId = await resolveProPartyId();
  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Corps invalide.", details: parsed.error.flatten() }, { status: 400 });
  }
  const peer =
    parsed.data.peerPartyId ??
    (partyId === DEMO_PARTY_LOUEUR ? DEMO_PARTY_BTP : partyId === DEMO_PARTY_BTP ? DEMO_PARTY_LOUEUR : null);
  if (!peer) {
    return NextResponse.json(
      { error: "Indiquez peerPartyId (identifiant de l’interlocuteur) hors mode démo." },
      { status: 400 }
    );
  }
  let participantAId: string;
  let participantBId: string;
  try {
    const pair = normalizeParticipantPair(partyId, peer);
    participantAId = pair.participantAId;
    participantBId = pair.participantBId;
  } catch {
    return NextResponse.json({ error: "Interlocuteur identique." }, { status: 400 });
  }
  const retention = addRetentionMonths();
  const tenant = await getCurrentTenant();
  const thread = await prisma.proMessagingThread.create({
    data: {
      tenantId: tenant.id,
      participantAId,
      participantBId,
      title: parsed.data.title,
      safetyBannerAckAt: null,
      retentionExpiresAt: retention,
    },
    select: { id: true, title: true, participantAId: true, participantBId: true },
  });
  const inviteRecipient =
    thread.participantAId === partyId ? thread.participantBId : thread.participantAId;
  await prisma.proNotification.create({
    data: {
      threadId: thread.id,
      recipientPartyId: inviteRecipient,
      kind: ProNotificationKind.new_message,
      title: "Nouveau fil professionnel",
      body: parsed.data.title,
      retentionExpiresAt: retention,
      payload: { emailStub: true, template: "pro_thread_invite" },
    },
  });
  return NextResponse.json({ thread });
}
