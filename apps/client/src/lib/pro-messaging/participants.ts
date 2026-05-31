import type { ProMessagingThread } from "@prisma/client";

export function normalizeParticipantPair(
  userId: string,
  peerPartyId: string
): { participantAId: string; participantBId: string } {
  if (userId === peerPartyId) {
    throw new Error("peer_identique");
  }
  return userId < peerPartyId
    ? { participantAId: userId, participantBId: peerPartyId }
    : { participantAId: peerPartyId, participantBId: userId };
}

export function isProThreadParticipant(
  thread: Pick<ProMessagingThread, "participantAId" | "participantBId">,
  userId: string
): boolean {
  return thread.participantAId === userId || thread.participantBId === userId;
}

export function otherParticipantId(
  thread: Pick<ProMessagingThread, "participantAId" | "participantBId">,
  userId: string
): string | null {
  if (thread.participantAId === userId) return thread.participantBId;
  if (thread.participantBId === userId) return thread.participantAId;
  return null;
}
