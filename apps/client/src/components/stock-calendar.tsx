"use client";

import Calendar from "react-calendar";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { DateAvailStatus } from "@/lib/database.types";

type ValuePiece = Date | null;
type Value = ValuePiece | [ValuePiece, ValuePiece];

const statusLabel: Record<DateAvailStatus, string> = {
  full: "Disponible",
  limited: "Limité",
  none: "Indispo",
};

export function StockCalendar({
  toolId,
  initial,
}: {
  toolId: string;
  initial: { d: string; status: DateAvailStatus }[];
}) {
  const [map, setMap] = useState<Record<string, DateAvailStatus>>(() => {
    const o: Record<string, DateAvailStatus> = {};
    initial.forEach((x) => {
      o[x.d] = x.status;
    });
    return o;
  });
  const [mode, setMode] = useState<DateAvailStatus>("full");
  const [range, setRange] = useState<Value>(new Date());

  const marked = useMemo(() => map, [map]);

  function format(d: Date) {
    return d.toISOString().slice(0, 10);
  }

  function onChange(next: Value) {
    setRange(next);
    const d = Array.isArray(next) ? next[0] : next;
    if (!d) return;
    const key = format(d);
    setMap((prev) => ({
      ...prev,
      [key]: mode,
    }));
    toast.success(`Jour ${key} → ${statusLabel[mode]}`);
  }

  async function save() {
    const dates = Object.entries(map).map(([d, status]) => ({ d, status }));
    const res = await fetch("/api/stock/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toolId, dates }),
    });
    if (!res.ok) {
      const j = await res.json();
      toast.error(j.error ?? "Erreur sauvegarde");
      return;
    }
    toast.success("Disponibilités enregistrées");
  }

  function tileClass({ date }: { date: Date }) {
    const key = format(date);
    const s = marked[key];
    if (s === "full") return "bg-success/15 dark:bg-success/25";
    if (s === "limited") return "bg-warning/15 dark:bg-warning/25";
    if (s === "none") return "bg-danger/15 dark:bg-danger/25";
    return "";
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["full", "🟢 Dispo"],
            ["limited", "🟡 Limité"],
            ["none", "🔴 Indispo"],
          ] as const
        ).map(([k, label]) => (
          <Button
            key={k}
            type="button"
            size="sm"
            variant={mode === k ? "default" : "outline"}
            onClick={() => setMode(k)}
          >
            {label}
          </Button>
        ))}
      </div>
      <Calendar
        value={range}
        onChange={onChange}
        locale="fr-FR"
        tileClassName={tileClass}
      />
      <Button type="button" onClick={save}>
        Enregistrer les changements
      </Button>
    </div>
  );
}
