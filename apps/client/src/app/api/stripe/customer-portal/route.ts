import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const stripe = getStripe();
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const customerId = user.user_metadata?.stripe_customer_id as
      | string
      | undefined;

    if (!customerId) {
      return NextResponse.json(
        { error: "Aucun paiement enregistré — effectuez d’abord une réservation." },
        { status: 400 }
      );
    }

    const { siteUrl } = getPublicEnv();
    const base = siteUrl.replace(/\/$/, "");

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${base}/dashboard/client`,
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur" },
      { status: 500 }
    );
  }
}
