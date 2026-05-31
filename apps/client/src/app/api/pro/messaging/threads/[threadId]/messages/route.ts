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
  body: z.string().min(1).max(8000),
  attachments: z
    .array(z.object({ name: z.string(), url: z.string(), mime: z.string().optional() }))
    .optional(),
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
          "Vous devez confirmer la consigne de sécurité avant d’envoyer un message.",
      },
      { status: 403 }
    );
  }

  const json = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message invalide." }, { status: 422 });
  }

  const attachments = parsed.data.attachments ?? [];
  const retentionExpiresAt = nextProRetentionExpiresAt();
  const msg = await prisma.proMessagingMessage.create({
    data: {
      threadId,
      senderPartyId: partyId,
      body: parsed.data.body.trim(),
      attachments: attachments as object[],
      retentionExpiresAt,
    },
    select: { id: true, body: true, createdAt: true, senderPartyId: true },
  });

  await prisma.proMessagingThread.update({
    where: { id: threadId },
    data: {
      retentionExpiresAt,
      updatedAt: new Date(),
    },
  });

  const other = otherParticipantId(thread, partyId);
  if (other) {
    await prisma.proNotification.create({
      data: {
        threadId,
        recipientPartyId: other,
        kind: ProNotificationKind.new_message,
        title: "Nouveau message (messagerie pro)",
        body: parsed.data.body.slice(0, 500),
        retentionExpiresAt,
        payload: { message_id: msg.id, attachmentCount: attachments.length },
      },
    });
    stubProMessagingEmail({
      toPartyId: other,
      subject: `LOC INTER TP — message sur « ${thread.title} »`,
      text: parsed.data.body,
    });
  }

  return NextResponse.json({ message: msg });
}
