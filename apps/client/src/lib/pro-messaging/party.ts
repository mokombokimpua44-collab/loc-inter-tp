import { createClient } from "@/lib/supabase/server";

export const PRO_PARTY_COOKIE = "pro_messaging_party_id";

/** Clés démo seed — alignées sur `scripts/seed-btp-skeleton.ts` */
export const DEMO_PARTY_LOUEUR = "demo_party_loueur";
export const DEMO_PARTY_BTP = "demo_party_btp";

export async function resolveProPartyId(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user?.id) return user.id;

  const { cookies } = await import("next/headers");
  const jar = await cookies();
  const fromCookie = jar.get(PRO_PARTY_COOKIE)?.value?.trim();
  if (fromCookie === DEMO_PARTY_LOUEUR || fromCookie === DEMO_PARTY_BTP) {
    return fromCookie;
  }
  return DEMO_PARTY_LOUEUR;
}

/** Identifiant partie pour les routes messagerie pro : session Supabase ou cookie démo. */
export async function resolveActorPartyId(): Promise<string> {
  return resolveProPartyId();
}

export function isThreadParticipant(
  thread: { participantAId: string; participantBId: string },
  partyId: string
): boolean {
  return thread.participantAId === partyId || thread.participantBId === partyId;
}

export function otherPartyId(
  thread: { participantAId: string; participantBId: string },
  partyId: string
): string {
  return thread.participantAId === partyId ? thread.participantBId : thread.participantAId;
}
