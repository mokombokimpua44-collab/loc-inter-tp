import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  to: z.string().min(8),
  body: z.string().min(2).max(1400),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (!sid || !token || !from) {
    return NextResponse.json(
      { error: "Twilio non configuré (TWILIO_*)" },
      { status: 503 }
    );
  }

  const twilio = (await import("twilio")).default;
  const client = twilio(sid, token);
  await client.messages.create({
    from,
    to: parsed.data.to,
    body: parsed.data.body,
  });

  return NextResponse.json({ ok: true });
}
