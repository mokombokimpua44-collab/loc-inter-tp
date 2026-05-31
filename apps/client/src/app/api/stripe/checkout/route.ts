import { DEPOSIT_RATIO, formatEUR } from "@/lib/constants";
import { getPublicEnv, hasSupabase } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import {
  type BookingRow,
  rangeConflictsWithBookings,
} from "@/lib/planning/bookings";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  toolId: z.string().uuid(),
  startDate: z.string(),
  endDate: z.string(),
  paymentPart: z.enum(["deposit", "balance"]).default("deposit"),
  reservationId: z.string().uuid().optional(),
});

function daysInclusive(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.ceil(
    (e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(1, diff + 1);
}

export async function POST(req: Request) {
  try {
    if (!hasSupabase()) {
      return NextResponse.json(
        { error: "Configurez Supabase pour les réservations." },
        { status: 503 }
      );
    }
    getStripe();

    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
    }

    const { toolId, startDate, endDate, paymentPart, reservationId } = parsed.data;
    const { data: tool, error: toolError } = await supabase
      .from("tools")
      .select("*")
      .eq("id", toolId)
      .maybeSingle();

    if (toolError || !tool) {
      return NextResponse.json({ error: "Outil introuvable" }, { status: 404 });
    }

    const tenantId = tool.tenant_id as string | undefined;
    if (!tenantId) {
      return NextResponse.json(
        { error: "Outil sans tenant — migration requise." },
        { status: 400 }
      );
    }

    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("id, start_date, end_date, status")
      .eq("tool_id", toolId);

    if (
      rangeConflictsWithBookings(
        startDate,
        endDate,
        (existingBookings ?? []) as BookingRow[]
      )
    ) {
      return NextResponse.json(
        { error: "Déjà réservé, choisissez d'autres dates" },
        { status: 409 }
      );
    }

    const days = daysInclusive(startDate, endDate);
    const amountTtc = days * tool.price_per_day_cents;
    const deposit = Math.round(amountTtc * DEPOSIT_RATIO);
    const balance = amountTtc - deposit;

    const stripe = getStripe();
    const { siteUrl } = getPublicEnv();
    const base = siteUrl.replace(/\/$/, "");

    if (paymentPart === "deposit") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const { data: reservation, error: resError } = await supabase
        .from("reservations")
        .insert({
          tool_id: toolId,
          client_id: user.id,
          agence_id: tool.agence_id,
          tenant_id: tenantId,
          start_date: startDate,
          end_date: endDate,
          status: "pending",
          amount_ttc_cents: amountTtc,
          deposit_cents: deposit,
          balance_cents: balance,
        })
        .select("*")
        .single();

      if (resError || !reservation) {
        return NextResponse.json(
          { error: resError?.message ?? "Réservation impossible" },
          { status: 400 }
        );
      }

      const { error: bookErr } = await supabase.from("bookings").insert({
        tool_id: toolId,
        tenant_id: tenantId,
        start_date: startDate,
        end_date: endDate,
        status: "pending",
        client_id: user.id,
        reservation_id: reservation.id,
      });

      if (bookErr) {
        await supabase.from("reservations").delete().eq("id", reservation.id);
        return NextResponse.json(
          { error: bookErr.message ?? "Créneau indisponible" },
          { status: 409 }
        );
      }

      let session: Awaited<
        ReturnType<typeof stripe.checkout.sessions.create>
      >;
      try {
        session = await stripe.checkout.sessions.create({
          mode: "payment",
          customer_email: profile?.email ?? user.email ?? undefined,
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "eur",
                unit_amount: deposit,
                product_data: {
                  name: `Acompte 50 % — ${tool.title}`,
                  description: `${days} jour(s) — Total TTC ${formatEUR(amountTtc)}`,
                },
              },
            },
          ],
          success_url: `${base}/dashboard/client?paid=1`,
          cancel_url: `${base}/outil/${tool.slug}?cancel=1`,
          metadata: {
            reservation_id: reservation.id,
            part: "deposit",
          },
        });
      } catch (e) {
        await supabase
          .from("bookings")
          .delete()
          .eq("reservation_id", reservation.id);
        await supabase.from("reservations").delete().eq("id", reservation.id);
        return NextResponse.json(
          { error: e instanceof Error ? e.message : "Stripe indisponible" },
          { status: 502 }
        );
      }

      if (!session.url) {
        await supabase
          .from("bookings")
          .delete()
          .eq("reservation_id", reservation.id);
        await supabase.from("reservations").delete().eq("id", reservation.id);
        return NextResponse.json(
          { error: "Stripe sans URL de session" },
          { status: 502 }
        );
      }

      await supabase
        .from("reservations")
        .update({ stripe_session_id: session.id })
        .eq("id", reservation.id);

      return NextResponse.json({ url: session.url });
    }

    if (!reservationId) {
      return NextResponse.json(
        { error: "reservationId requis pour le solde" },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("reservations")
      .select("*")
      .eq("id", reservationId)
      .eq("client_id", user.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    const payAmount = existing.balance_cents;
    if (payAmount <= 0) {
      return NextResponse.json({ error: "Solde déjà réglé" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: payAmount,
            product_data: {
              name: `Solde — ${tool.title}`,
              description: `Réservation ${reservationId}`,
            },
          },
        },
      ],
      success_url: `${base}/dashboard/client?balance=1`,
      cancel_url: `${base}/dashboard/client?cancel=1`,
      metadata: {
        reservation_id: reservationId,
        part: "balance",
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur Stripe" },
      { status: 500 }
    );
  }
}
