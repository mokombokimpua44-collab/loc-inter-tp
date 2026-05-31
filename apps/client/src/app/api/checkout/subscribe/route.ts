import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import { getSiteUrl } from "@/lib/site-url";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST() {
  if (!hasSupabase()) {
    return NextResponse.json({ error: "Supabase requis." }, { status: 400 });
  }

  const priceId = process.env.STRIPE_PRICE_ID_VENDEE;
  if (!priceId) {
    return NextResponse.json(
      { error: "STRIPE_PRICE_ID_VENDEE manquant." },
      { status: 500 }
    );
  }

  let stripe: ReturnType<typeof getStripe>;
  try {
    stripe = getStripe();
  } catch {
    return NextResponse.json({ error: "Stripe non configuré." }, { status: 500 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const site = getSiteUrl();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${site}/dashboard/pro?tab=factures&sub=ok`,
    cancel_url: `${site}/subscribe?cancel=1`,
    customer_email: user.email ?? undefined,
    client_reference_id: user.id,
    metadata: {
      plan: "vendee_saas",
      user_id: user.id,
    },
    subscription_data: {
      metadata: {
        plan: "vendee_saas",
        user_id: user.id,
      },
    },
  });

  if (!session.url) {
    return NextResponse.json({ error: "Session de paiement invalide." }, { status: 500 });
  }

  return NextResponse.json({ url: session.url });
}
