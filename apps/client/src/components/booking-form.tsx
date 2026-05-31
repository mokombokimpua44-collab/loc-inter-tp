"use client";

import { differenceInCalendarDays, parseISO } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Tool } from "@/lib/database.types";
import { DEPOSIT_RATIO, formatEUR } from "@/lib/constants";
import { hasSupabase } from "@/lib/env";
import type { BookingRow } from "@/lib/planning/bookings";
import { rangeConflictsWithBookings } from "@/lib/planning/bookings";

function daysInclusive(start: string, end: string) {
  try {
    const s = parseISO(start);
    const e = parseISO(end);
    return differenceInCalendarDays(e, s) + 1;
  } catch {
    return 0;
  }
}

type Props = {
  tool: Tool;
  bookings: BookingRow[];
  start: string;
  end: string;
  onDatesChange: (start: string, end: string) => void;
};

export function BookingForm({ tool, bookings, start, end, onDatesChange }: Props) {
  const [loading, setLoading] = useState(false);

  const days = start && end ? daysInclusive(start, end) : 0;
  const total = days > 0 ? days * tool.price_per_day_cents : 0;
  const deposit = total ? Math.round(total * DEPOSIT_RATIO) : 0;
  const balance = total - deposit;

  async function payDeposit() {
    if (!start || !end) {
      toast.error("Choisissez les dates.");
      return;
    }
    if (days <= 0) {
      toast.error("Plage de dates invalide.");
      return;
    }
    if (rangeConflictsWithBookings(start, end, bookings)) {
      toast.error("Déjà réservé, choisissez d'autres dates");
      return;
    }
    if (!hasSupabase()) {
      toast.error("Configurez Supabase pour activer le paiement.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolId: tool.id,
          startDate: start,
          endDate: end,
          paymentPart: "deposit",
        }),
      });
      const data = (await res.json()) as { error?: string; url?: string };
      if (res.status === 409) {
        toast.error(
          data.error ?? "Déjà réservé, choisissez d'autres dates"
        );
        return;
      }
      if (!res.ok) {
        throw new Error(data.error ?? "Erreur");
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Paiement impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start">Début</Label>
          <Input
            id="start"
            type="date"
            value={start}
            onChange={(e) => onDatesChange(e.target.value, end)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end">Fin</Label>
          <Input
            id="end"
            type="date"
            value={end}
            onChange={(e) => onDatesChange(start, e.target.value)}
          />
        </div>
      </div>
      {days > 0 && rangeConflictsWithBookings(start, end, bookings) && (
        <p className="text-accent-orange text-sm font-medium">
          Ces dates chevauchent une réservation ou un blocage — choisissez
          d’autres dates.
        </p>
      )}
      {days > 0 && (
        <div className="rounded-xl bg-muted/60 p-4 text-sm space-y-1">
          <p>
            Durée : <strong>{days} jour(s)</strong>
          </p>
          <p>
            Total TTC estimé : <strong>{formatEUR(total)}</strong>
          </p>
          <p>
            Acompte 50 % : <strong>{formatEUR(deposit)}</strong> — Solde :{" "}
            <strong>{formatEUR(balance)}</strong>
          </p>
        </div>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={
          loading ||
          !days ||
          rangeConflictsWithBookings(start, end, bookings)
        }
        onClick={payDeposit}
      >
        {loading
          ? "Redirection vers le paiement…"
          : `Réserver — payer l’acompte ${deposit ? formatEUR(deposit) : "…"}`}
      </Button>
      <p className="text-muted-foreground text-center text-xs">
        Paiement sécurisé par carte bancaire. Le solde est réglé depuis votre
        espace client.
      </p>
    </div>
  );
}
