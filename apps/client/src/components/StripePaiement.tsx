"use client";

import { loadStripe } from "@stripe/stripe-js";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getPublicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";

export type EnginStripeLine = {
  id: string;
  ville: string;
  type: string;
  prix_jour: number;
};

type StripePaiementProps = {
  engin: EnginStripeLine;
  onSuccess?: () => void;
  className?: string;
};

function useStripePromise() {
  return useMemo(() => {
    const pk = getPublicEnv().stripePublishableKey;
    return pk ? loadStripe(pk) : null;
  }, []);
}

export default function StripePaiement({
  engin,
  onSuccess,
  className,
}: StripePaiementProps) {
  const stripePromise = useStripePromise();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePaiement = async () => {
    setError(null);
    if (!stripePromise) {
      setError(
        "Clé Stripe publique absente : définissez NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY."
      );
      return;
    }

    setLoading(true);
    try {
      const stripe = await stripePromise;
      if (!stripe) {
        setError("Impossible d’initialiser Stripe.");
        return;
      }

      const response = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engin_id: engin.id,
          amount: Math.round(engin.prix_jour * 100),
          ville: engin.ville,
        }),
      });

      const data = (await response.json()) as {
        sessionId?: string;
        error?: string;
      };

      if (!response.ok || !data.sessionId) {
        setError(data.error ?? "Paiement indisponible pour le moment.");
        return;
      }

      const { error: stripeError } = await stripe.redirectToCheckout({
        sessionId: data.sessionId,
      });

      if (stripeError) {
        setError(stripeError.message ?? "Erreur Stripe.");
        return;
      }

      onSuccess?.();
    } finally {
      setLoading(false);
    }
  };

  const prix =
    typeof engin.prix_jour === "number" && Number.isFinite(engin.prix_jour)
      ? Math.round(engin.prix_jour)
      : engin.prix_jour;

  return (
    <div className={cn("space-y-2", className)}>
      <Button
        type="button"
        onClick={() => void handlePaiement()}
        disabled={loading}
        className="h-auto w-full bg-gradient-to-r from-green-600 to-green-700 py-4 text-base font-semibold hover:from-green-700 hover:to-green-800"
      >
        {loading ? "Paiement…" : `Réserver ${engin.type} — ${prix} € / jour`}
      </Button>
      {error ? (
        <p className="text-center text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
