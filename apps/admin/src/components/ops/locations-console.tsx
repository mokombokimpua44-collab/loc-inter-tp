"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Truck, TrendingUp } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export type LocationRow = {
  id: string;
  start_date: string;
  end_date: string;
  status: string;
  amount_ttc_cents: number | null;
  created_at: string;
  tool_title: string;
  client_name: string;
  chantier: string | null;
};

const RES_STATUS = [
  "pending",
  "deposit_paid",
  "paid",
  "completed",
  "cancelled",
  "rejected",
] as const;

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  deposit_paid: "Acompte",
  paid: "Payée",
  completed: "Terminée",
  cancelled: "Annulée",
  rejected: "Refusée",
};

/** Filtres regroupés (proche Base44) → statuts SQL */
const FILTER_BUCKETS = [
  { value: "tous", label: "Tous statuts" },
  { value: "en_cours", label: "En cours" },
  { value: "terminée", label: "Terminée" },
  { value: "payée", label: "Payée" },
  { value: "en_retard", label: "En retard (fin dépassée)" },
  { value: "annulée", label: "Annulée / refus" },
] as const;

function matchesBucket(
  status: string,
  startDate: string,
  endDate: string,
  bucket: string
): boolean {
  if (bucket === "tous") return true;
  if (bucket === "en_cours")
    return status === "pending" || status === "deposit_paid";
  if (bucket === "terminée") return status === "completed";
  if (bucket === "payée") return status === "paid";
  if (bucket === "annulée") return status === "cancelled" || status === "rejected";
  if (bucket === "en_retard") {
    if (status === "paid" || status === "completed" || status === "cancelled" || status === "rejected")
      return false;
    const end = new Date(endDate + "T12:00:00");
    return end < new Date();
  }
  return true;
}

function formatEU(cents: number | null) {
  return `${((cents ?? 0) / 100).toFixed(2)} €`;
}

function dayCount(start: string, end: string) {
  const a = new Date(start + "T12:00:00").getTime();
  const b = new Date(end + "T12:00:00").getTime();
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

function refShort(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export function LocationsConsole({ initialRows }: { initialRows: LocationRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [filterBucket, setFilterBucket] = useState<string>("tous");

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return initialRows.filter((r) => {
      if (!matchesBucket(r.status, r.start_date, r.end_date, filterBucket))
        return false;
      if (!qq) return true;
      return (
        r.client_name.toLowerCase().includes(qq) ||
        r.tool_title.toLowerCase().includes(qq) ||
        (r.chantier && r.chantier.toLowerCase().includes(qq)) ||
        refShort(r.id).toLowerCase().includes(qq)
      );
    });
  }, [initialRows, q, filterBucket]);

  const kpis = useMemo(() => {
    const paidCents = initialRows
      .filter((r) => r.status === "paid")
      .reduce((s, r) => s + (r.amount_ttc_cents ?? 0), 0);
    const enCours = initialRows.filter(
      (r) => r.status === "pending" || r.status === "deposit_paid"
    ).length;
    return { paidCents, enCours };
  }, [initialRows]);

  const updateStatus = (id: string, next: string) => {
    if (!RES_STATUS.includes(next as (typeof RES_STATUS)[number])) return;
    startTransition(async () => {
      const supabase = createBrowserSupabase();
      const { error } = await supabase
        .from("reservations")
        .update({ status: next })
        .eq("id", id);
      if (!error) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Locations</h2>
          <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
            {initialRows.length} location(s) — source :{" "}
            <code className="text-xs text-gray-500">reservations</code> (matériel + client + période).
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-4">
          <p className="text-xs text-[var(--color-ops-muted)]">CA encaissé (résas payées)</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">
            {formatEU(kpis.paidCents)}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-4">
          <p className="text-xs text-[var(--color-ops-muted)]">Locations en cours</p>
          <p className="mt-1 text-xl font-bold text-sky-400">{kpis.enCours}</p>
        </div>
        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-4">
          <p className="text-xs text-[var(--color-ops-muted)]">Marge moy.</p>
          <p className="mt-1 flex items-center gap-2 text-xl font-bold text-gray-500">
            <TrendingUp className="h-5 w-5" aria-hidden />
            —
          </p>
          <p className="mt-1 text-[10px] text-gray-500">
            Non calculée (ajoutez coûts / marge côté données si besoin).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-[200px] max-w-md flex-1 text-xs text-[var(--color-ops-muted)]">
          Recherche
          <Search className="pointer-events-none absolute left-3 top-[26px] h-4 w-4 text-gray-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Client, matériel, ville, ref…"
            className="mt-1 w-full rounded-md border border-[var(--color-ops-border)] bg-black/30 py-2 pl-9 pr-3 text-sm text-white placeholder:text-gray-600"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Statut
          <select
            value={filterBucket}
            onChange={(e) => setFilterBucket(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            {FILTER_BUCKETS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-black/30 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-4 py-3">N°</th>
              <th className="px-4 py-3">Client / chantier</th>
              <th className="px-4 py-3">Matériel</th>
              <th className="px-4 py-3">Période</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Total TTC</th>
              <th className="px-4 py-3 text-right">Marge</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-ops-border)]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-[var(--color-ops-muted)]">
                  <Truck className="mx-auto mb-2 h-8 w-8 opacity-40" aria-hidden />
                  Aucune location ne correspond.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-mono text-xs text-white">{refShort(r.id)}</td>
                  <td className="max-w-[220px] px-4 py-3">
                    <p className="font-medium text-white">{r.client_name}</p>
                    {r.chantier && (
                      <p className="text-xs text-gray-500">{r.chantier}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-200">{r.tool_title}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-400">
                    {new Date(r.start_date + "T12:00:00").toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                    })}
                    {" → "}
                    {new Date(r.end_date + "T12:00:00").toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      year: "2-digit",
                    })}
                    <span className="ml-1 text-emerald-400/90">
                      ({dayCount(r.start_date, r.end_date)} j)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      disabled={pending}
                      onChange={(e) => updateStatus(r.id, e.target.value)}
                      className="max-w-[200px] rounded-md border border-[var(--color-ops-border)] bg-black/40 px-2 py-1 text-xs text-white"
                    >
                      {RES_STATUS.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s] ?? s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    {formatEU(r.amount_ttc_cents)}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">—</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
