import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(30).optional().or(z.literal("")),
  message: z.string().min(10).max(4000),
});

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Vérifiez les champs (message 10 caractères min.)" },
      { status: 400 }
    );
  }

  const inbox = process.env.CONTACT_INBOX?.trim();
  const key = process.env.RESEND_API_KEY;
  if (!key || !inbox) {
    return NextResponse.json(
      {
        error:
          "Messagerie non configurée : ajoutez CONTACT_INBOX et RESEND_API_KEY dans .env",
      },
      { status: 503 }
    );
  }

  const { name, email, phone, message } = parsed.data;
  const { Resend } = await import("resend");
  const resend = new Resend(key);
  const from = process.env.RESEND_FROM ?? "Contact <onboarding@resend.dev>";

  await resend.emails.send({
    from,
    to: inbox,
    replyTo: email,
    subject: `[Contact site] ${name}`,
    html: `
      <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
      <p><strong>Email :</strong> ${escapeHtml(email)}</p>
      ${phone ? `<p><strong>Tél. :</strong> ${escapeHtml(phone)}</p>` : ""}
      <p><strong>Message :</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>
    `,
  });

  return NextResponse.json({ ok: true });
}
