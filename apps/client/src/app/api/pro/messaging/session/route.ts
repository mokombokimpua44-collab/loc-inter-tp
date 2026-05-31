import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { DEMO_PARTY_BTP, DEMO_PARTY_LOUEUR, PRO_PARTY_COOKIE } from "@/lib/pro-messaging/party";

export const runtime = "nodejs";

const schema = z.object({
  partyId: z.enum([DEMO_PARTY_LOUEUR, DEMO_PARTY_BTP]),
});

export async function POST(req: Request) {
  const raw = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "partyId invalide." }, { status: 400 });
  }
  const jar = await cookies();
  jar.set(PRO_PARTY_COOKIE, parsed.data.partyId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    sameSite: "lax",
  });
  return NextResponse.json({ ok: true, partyId: parsed.data.partyId });
}
