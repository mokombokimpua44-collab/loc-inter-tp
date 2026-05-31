import { buildInvoicePdfBytes } from "@/lib/invoice-pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { NextResponse } from "next/server";
import type Stripe from "stripe";

export const runtime = "nodejs";

async function sendNotifications(opts: {
  toEmail: string;
  phone?: string | null;
  subject: string;
  html: string;
}) {
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const { Resend } = await import("resend");
    const resend = new Resend(resendKey);
    await resend.emails.send({
      from: process.env.RESEND_FROM ?? "LOCINTER.TP <onboarding@resend.dev>",
      to: opts.toEmail,
      subject: opts.subject,
      html: opts.html,
    });
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (sid && token && from && opts.phone) {
    const twilio = (await import("twilio")).default;
    const client = twilio(sid, token);
    await client.messages.create({
      from,
      to: opts.phone,
      body: opts.subject,
    });
  }
}

export async function POST(req: Request) {
  let stripe: ReturnType<typeof getStripe>;
  try {
    stripe = getStripe();
  } catch {
    return NextResponse.json({ error: "Stripe non configuré" }, { status: 500 });
  }

  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) {
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 400 });
  }

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const plan = session.metadata?.plan;

    if (plan === "vendee_saas" && session.mode === "subscription") {
      const userId = session.metadata?.user_id ?? session.client_reference_id;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer?.id;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;

      if (userId && customerId && subscriptionId) {
        try {
          const admin = createAdminClient();
          await admin
            .from("profiles")
            .update({
              subscription_status: "active",
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
            })
            .eq("id", userId);
        } catch (e) {
          console.error("Subscription webhook", e);
        }
      }
    }

    const reservationId = session.metadata?.reservation_id;
    const part = session.metadata?.part;

    if (reservationId) {
      try {
        const admin = createAdminClient();

        const { data: reservation } = await admin
          .from("reservations")
          .select("*")
          .eq("id", reservationId)
          .maybeSingle();

        if (!reservation) {
          return NextResponse.json({ received: true });
        }

        const [{ data: tool }, { data: profile }, { data: tenantRow }] =
          await Promise.all([
            admin.from("tools").select("title").eq("id", reservation.tool_id).maybeSingle(),
            admin
              .from("profiles")
              .select("email, phone, full_name")
              .eq("id", reservation.client_id)
              .maybeSingle(),
            admin
              .from("tenants")
              .select("name, branding")
              .eq("id", reservation.tenant_id as string)
              .maybeSingle(),
          ]);

        const branding = tenantRow?.branding as { productName?: string } | undefined;
        const issuerName = branding?.productName ?? tenantRow?.name;

        const nextStatus =
          part === "balance"
            ? "paid"
            : part === "deposit"
              ? "deposit_paid"
              : "paid";

        await admin
          .from("reservations")
          .update({
            status: nextStatus,
            stripe_session_id: session.id,
            stripe_payment_intent_id:
              typeof session.payment_intent === "string"
                ? session.payment_intent
                : session.payment_intent?.id ?? null,
          })
          .eq("id", reservationId);

        const bookingStatus = "confirmed" as const;
        const { data: bookingRow } = await admin
          .from("bookings")
          .select("id")
          .eq("reservation_id", reservationId)
          .maybeSingle();

        if (bookingRow) {
          await admin
            .from("bookings")
            .update({ status: bookingStatus })
            .eq("id", bookingRow.id);
        } else {
          await admin.from("bookings").insert({
            tool_id: reservation.tool_id as string,
            tenant_id: reservation.tenant_id as string,
            start_date: reservation.start_date as string,
            end_date: reservation.end_date as string,
            status: bookingStatus,
            client_id: reservation.client_id as string,
            reservation_id: reservationId,
          });
        }

        const toolTitle = tool?.title ?? "Location";

        if (profile?.email && nextStatus === "paid") {
          const pdf = await buildInvoicePdfBytes({
            invoiceNumber: reservationId.slice(0, 8).toUpperCase(),
            clientName: profile.full_name ?? "Client",
            clientEmail: profile.email,
            toolTitle,
            periodLabel: `${reservation.start_date} → ${reservation.end_date}`,
            amountTtcCents: reservation.amount_ttc_cents,
            issuedAt: new Date(),
            issuerName,
          });

          const path = `invoices/${reservationId}.pdf`;
          await admin.storage.from("tool-images").upload(path, pdf, {
            contentType: "application/pdf",
            upsert: true,
          });

          await admin
            .from("reservations")
            .update({ invoice_storage_path: path })
            .eq("id", reservationId);

          await sendNotifications({
            toEmail: profile.email,
            phone: profile.phone,
            subject: `Facture LOCINTER.TP — ${toolTitle}`,
            html: `<p>Bonjour ${profile.full_name ?? ""},</p><p>Votre paiement est confirmé. PDF disponible dans votre espace client.</p>`,
          });
        } else if (profile?.email && nextStatus === "deposit_paid") {
          await sendNotifications({
            toEmail: profile.email,
            phone: profile.phone,
            subject: `Acompte reçu — ${toolTitle}`,
            html: `<p>Bonjour ${profile.full_name ?? ""},</p><p>Votre acompte 50 % est bien enregistré. Le solde sera dû avant la fin de location.</p>`,
          });
        }

        await admin.from("audit_logs").insert({
          action: "stripe_checkout_completed",
          entity: "reservation",
          entity_id: reservationId,
          metadata: { part: part ?? "unknown" },
        });
      } catch (e) {
        console.error("Webhook processing error", e);
      }
    }
  }

  return NextResponse.json({ received: true });
}
