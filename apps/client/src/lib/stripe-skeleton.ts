/**
 * Stripe Connect — squelette sans mouvement d’argent réel.
 * Les routes `/api/payments` s’appuient sur ces helpers lorsque `STRIPE_SECRET_KEY` est absent.
 */

export type MockConnectPaymentIntent = {
  id: string;
  client_secret: string;
  amount: number;
  currency: string;
  connect_destination?: string;
};

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function createMockConnectPaymentIntent(input: {
  amountCents: number;
  currency: string;
  connectAccountId?: string;
}): MockConnectPaymentIntent {
  const id = `pi_mock_${Date.now().toString(36)}`;
  return {
    id,
    client_secret: `${id}_secret_stub`,
    amount: input.amountCents,
    currency: input.currency.toLowerCase(),
    connect_destination: input.connectAccountId,
  };
}
