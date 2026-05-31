"use client";

import { DEPENSE_CATEGORIES } from "@locintertp/shared";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ExportComptaButton } from "@/components/ops/export-compta-button";

export { DEPENSE_CATEGORIES };

export type DepenseRow = {
  id: string;
  label: string;
  status: string;
  amount_ttc_cents: number | null;
  expense_date: string;
  category: string | null;
  created_at: string;
  metadata?: Record<string, unknown> | null;
};

const STATUS_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "pending", label: "En attente" },
  { value: "paid", label: "Payée" },
  { value: "cancelled", label: "Annulée" },
] as const;

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  paid: "Payée",
  cancelled: "Annulée",
};

function formatEU(cents: number | null) {
  return `${((cents ?? 0) / 100).toFixed(2)} €`;
}

function formatEUPlain(cents: number) {
  return (cents / 100).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string | undefined {
  const v = meta?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** Fournisseur / contrepartie : champs optionnels dans metadata (pas Base44). */
function fournisseurDepuisMeta(meta: Record<string, unknown> | null | undefined): string {
  return (
    metaStr(meta, "fournisseur_nom") ??
    metaStr(meta, "fournisseur") ??
    metaStr(meta, "supplier") ??
    "—"
  );
}

function modePaiementDepuisMeta(meta: Record<string, unknown> | null | undefined): string {
  return metaStr(meta, "mode_paiement") ?? metaStr(meta, "mode") ?? "—";
}

function expenseInRange(
  expense_date: string,
  from: string | null,
  to: string | null
): boolean {
  if (!from && !to) return true;
  const t = new Date(expense_date + "T12:00:00").getTime();
  if (from && t < new Date(from + "T00:00:00").getTime()) return false;
  if (to && t > new Date(to + "T23:59:59.999").getTime()) return false;
  return true;
}

function catLabel(cat: string) {
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

export function DepensesConsole({
  initialRows,
  exportYear,
  exportMonth,
}: {
  initialRows: DepenseRow[];
  exportYear: number;
  exportMonth: number;
}) {
  const [q, setQ] = useState("");
  const [filterCat, setFilterCat] = useState<string>("tous");
  const [status, setStatus] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return initialRows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (filterCat !== "tous") {
        const rc = (r.category ?? "").toLowerCase().trim();
        if (rc !== filterCat) return false;
      }
      if (qq) {
        const labelOk = r.label.toLowerCase().includes(qq);
        const catOk = (r.category ?? "").toLowerCase().includes(qq);
        const fourRaw = fournisseurDepuisMeta(r.metadata ?? undefined);
        const fourOk =
          fourRaw !== "—" && fourRaw.toLowerCase().includes(qq);
        if (!labelOk && !catOk && !fourOk) return false;
      }
      if (!expenseInRange(r.expense_date, dateFrom || null, dateTo || null))
        return false;
      return true;
    });
  }, [initialRows, q, filterCat, status, dateFrom, dateTo]);

  const totalFilteredCents = useMemo(
    () => filtered.reduce((s, r) => s + (r.amount_ttc_cents ?? 0), 0),
    [filtered]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-white">Dépenses</h2>
          <p className="text-sm text-[var(--color-ops-muted)]">
            {initialRows.length} dépense(s)
            {filtered.length !== initialRows.length && (
              <> · {filtered.length} après filtres</>
            )}
            {" · "}
            Total filtré :{" "}
            <span className="font-semibold text-emerald-400">
              {formatEUPlain(totalFilteredCents)} €
            </span>
          </p>
          <p className="text-xs text-gray-500">
            Données Supabase (<code className="text-[11px]">ops_expenses</code>). Fournisseur et
            mode de paiement peuvent être renseignés dans <code className="text-[11px]">metadata</code>{" "}
            (<span className="italic">fournisseur_nom</span>,{" "}
            <span className="italic">mode_paiement</span>).
          </p>
        </div>
        <ExportComptaButton
          year={exportYear}
          month={exportMonth}
          label="Exporter Excel (mois courant)"
        />
      </div>

      <div className="grid gap-3 rounded-lg border border-[var(--color-ops-border)] bg-black/15 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <label className="relative flex min-w-0 flex-col gap-1 text-xs text-[var(--color-ops-muted)] xl:col-span-2">
          Recherche
          <Search className="pointer-events-none absolute left-3 top-[26px] h-4 w-4 text-gray-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Libellé, catégorie, fournisseur…"
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 py-2 pl-9 pr-3 text-sm text-white placeholder:text-gray-600"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Catégorie
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="tous">Toutes</option>
            {DEPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {catLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Statut de paiement
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Du
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-2 py-2 text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Au
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-2 py-2 text-sm text-white"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-black/30 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-4 py-3">Libellé</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Fournisseur</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3 text-right">Montant TTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-ops-border)]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-[var(--color-ops-muted)]"
                >
                  {(initialRows ?? []).length === 0
                    ? "Aucune dépense enregistrée."
                    : "Aucune dépense ne correspond aux filtres."}
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-medium text-white">{r.label}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-white/5 px-2 py-1 text-xs capitalize text-gray-300">
                      {r.category ?? "—"}
                    </span>
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-gray-400">
                    {fournisseurDepuisMeta(r.metadata ?? undefined)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-400">
                    {new Date(r.expense_date + "T12:00:00").toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-xs text-gray-200">
                      {STATUS_LABEL[r.status] ?? r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-gray-400">
                    {modePaiementDepuisMeta(r.metadata ?? undefined)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    {formatEU(r.amount_ttc_cents)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
