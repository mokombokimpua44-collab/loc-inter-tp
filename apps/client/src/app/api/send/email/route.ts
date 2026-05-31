import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  to: z.string().email(),
  subject: z.string().min(2),
  html: z.string().min(2),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "RESEND_API_KEY manquant" }, { status: 503 });
  }

  const { Resend } = await import("resend");
  const resend = new Resend(key);
  await resend.emails.send({
    from: process.env.RESEND_FROM ?? "LOCINTER.TP <onboarding@resend.dev>",
    to: parsed.data.to,
    subject: parsed.data.subject,
    html: parsed.data.html,
  });

  return NextResponse.json({ ok: true });
}
