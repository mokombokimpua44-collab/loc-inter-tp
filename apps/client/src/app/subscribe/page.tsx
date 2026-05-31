"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SubscribePage() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const start = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/checkout/subscribe", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      if (data.url) window.location.href = data.url as string;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Abonnement artisan — {PUBLIC_BRAND_NAME}</CardTitle>
          <CardDescription>
            À partir de 49 €/mois : devis assistés, suivi du stock, rendez-vous et
            facturation, dans une interface unique sécurisée.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vous devez être connecté en tant qu’artisan (profil loueur).
          </p>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button
            type="button"
            className="w-full"
            onClick={start}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Redirection…" : "Payer en ligne (carte bancaire)"}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login?next=/subscribe">Se connecter</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/">Retour</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
