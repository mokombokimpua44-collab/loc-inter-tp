"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function StripePortalButton() {
  async function openPortal() {
    try {
      const res = await fetch("/api/stripe/customer-portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Portail indisponible");
    }
  }

  return (
    <Button type="button" variant="outline" onClick={openPortal}>
      Gérer mes paiements
    </Button>
  );
}
