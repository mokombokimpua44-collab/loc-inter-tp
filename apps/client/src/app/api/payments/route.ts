import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createMockConnectPaymentIntent,
  isStripeConfigured,
} from "@/lib/stripe-skeleton";
import type { PaymentsResponse } from "@/lib/btp/skeleton-contracts";

const bodySchema = z.object({
  amountCents: z.number().int().positive().max(50_000_000).optional(),
  currency: z.string().length(3).optional(),
  connectAccountId: z.string().min(3).optional(),
});

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const amountCents = parsed.data.amountCents ?? 50_00;
  const currency = (parsed.data.currency ?? "EUR").toUpperCase();

  if (isStripeConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "stripe_sdk_required",
      hint:
        "STRIPE_SECRET_KEY est défini : branchez ici PaymentIntents / Connect réels selon votre flux.",
      amountCents,
      currency,
    });
  }

  const mock = createMockConnectPaymentIntent({
    amountCents,
    currency,
    connectAccountId: parsed.data.connectAccountId,
  });

  const body: PaymentsResponse = {
    ok: true,
    mode: "mock_stripe_connect",
    clientSecret: mock.client_secret,
    paymentIntentId: mock.id,
  };
  return NextResponse.json(body);
}
