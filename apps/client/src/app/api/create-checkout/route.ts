import { formatEUR } from "@/lib/constants";
import { getPublicEnv, hasSupabase } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Base publique absolue : en priorité `Origin` (navigateur), sinon `NEXT_PUBLIC_SITE_URL`. */
function resolvePublicBase(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/$/, "");
  }
  const { siteUrl } = getPublicEnv();
  return siteUrl.replace(/\/$/, "");
}

const bodySchema = z.object({
  engin_id: z.string().uuid(),
  /** Conservé pour compatibilité client ; le montant réel est toujours recalculé côté serveur. */
  amount: z.number().int().positive().optional(),
  ville: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    if (!hasSupabase()) {
      return NextResponse.json(
        { error: "Supabase n’est pas configuré." },
        { status: 503 }
      );
    }

    getStripe();

    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    const { engin_id } = parsed.data;

    const supabase = await createClient();
    const { data: engin, error: enginError } = await supabase
      .from("engins")
      .select("id, ville, type, prix_jour, status")
      .eq("id", engin_id)
      .maybeSingle();

    if (enginError || !engin) {
      return NextResponse.json({ error: "Engin introuvable." }, { status: 404 });
    }

    if (engin.status !== "disponible") {
      return NextResponse.json(
        { error: "Cet engin n’est pas disponible à la réservation." },
        { status: 409 }
      );
    }

    const prix = Number(engin.prix_jour);
    if (!Number.isFinite(prix) || prix < 0) {
      return NextResponse.json({ error: "Prix invalide." }, { status: 400 });
    }

    const unitAmountCents = Math.round(prix * 100);
    if (unitAmountCents < 50) {
      return NextResponse.json(
        { error: "Montant trop faible pour un paiement carte." },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const base = resolvePublicBase(req);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: unitAmountCents,
            product_data: {
              name: `Location — ${engin.type} (${engin.ville})`,
              description: `1 jour — ${formatEUR(unitAmountCents)}`,
            },
          },
        },
      ],
      success_url: `${base}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/cancel`,
      metadata: {
        engin_id: engin.id,
        ville: engin.ville,
        type: engin.type,
      },
    });

    if (!session.id) {
      return NextResponse.json(
        { error: "Stripe n’a pas renvoyé de session." },
        { status: 502 }
      );
    }

    return NextResponse.json({ sessionId: session.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur Stripe." },
      { status: 500 }
    );
  }
}
