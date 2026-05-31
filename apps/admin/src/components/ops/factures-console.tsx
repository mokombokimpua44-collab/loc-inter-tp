"use client";

import { FACTURE_DOC_TYPES } from "@locintertp/shared";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  FileDown,
  List,
  Mail,
  Search,
} from "lucide-react";
import { ExportComptaButton } from "@/components/ops/export-compta-button";
import { generateFacturePdf } from "@/lib/generate-facture-pdf";

export type FactureRow = {
  id: string;
  reference: string;
  status: string;
  amount_ttc_cents: number | null;
  due_date: string | null;
  created_at: string;
  metadata?: Record<string, unknown> | null;
  business_clients?: {
    name: string;
    company_name: string | null;
    email: string | null;
  } | null;
};

const DOC_TYPES = FACTURE_DOC_TYPES;
type DocType = (typeof DOC_TYPES)[number];

export { FACTURE_DOC_TYPES };

const STATUS_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "draft", label: "Brouillon" },
  { value: "sent", label: "Envoyée" },
  { value: "paid", label: "Payée" },
  { value: "overdue", label: "En retard" },
  { value: "cancelled", label: "Annulée" },
] as const;

const STATUS_LABEL: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
  overdue: "En retard",
  cancelled: "Annulée",
};

const DOC_LABEL: Record<DocType, string> = {
  facture: "Facture",
  devis: "Devis",
  avoir: "Avoir",
};

function formatEU(cents: number | null) {
  return `${((cents ?? 0) / 100).toFixed(2)} €`;
}

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string | undefined {
  const v = meta?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function docTypeFromRow(r: FactureRow): DocType {
  const t = metaStr(r.metadata ?? undefined, "doc_type")?.toLowerCase();
  if (t === "devis" || t === "avoir" || t === "facture") return t;
  return "facture";
}

function clientLabel(r: FactureRow): string {
  const nom = metaStr(r.metadata ?? undefined, "client_nom");
  if (nom) return nom;
  const bc = r.business_clients;
  if (!bc) return "—";
  return (bc.company_name?.trim() || bc.name?.trim() || "—") as string;
}

function clientEmail(r: FactureRow): string | null {
  const m = metaStr(r.metadata ?? undefined, "client_email");
  if (m) return m;
  return r.business_clients?.email?.trim() || null;
}

function parseYmd(iso: string | null): { y: number; m: number; d: number } | null {
  if (!iso) return null;
  const [y, mo, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !mo || !d) return null;
  return { y, m: mo, d };
}

function createdInRange(
  created_at: string,
  from: string | null,
  to: string | null
): boolean {
  if (!from && !to) return true;
  const c = new Date(created_at).getTime();
  if (from && c < new Date(from + "T00:00:00").getTime()) return false;
  if (to && c > new Date(to + "T23:59:59.999").getTime()) return false;
  return true;
}

function dueInRange(
  due_date: string | null,
  from: string | null,
  to: string | null
): boolean {
  if (!from && !to) return true;
  if (!due_date) return false;
  const t = new Date(due_date + "T12:00:00").getTime();
  if (from && t < new Date(from + "T00:00:00").getTime()) return false;
  if (to && t > new Date(to + "T23:59:59.999").getTime()) return false;
  return true;
}

function relanceMailto(r: FactureRow): string | null {
  const email = clientEmail(r);
  if (!email) return null;
  const ref = r.reference;
  const subject = encodeURIComponent(`Relance — facture ${ref} — LOC INTER TP`);
  const body = encodeURIComponent(
    `Bonjour,\n\nNous nous permettons de vous relancer concernant la facture ${ref}.\n\nCordialement,\nLOC INTER TP`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

export function FacturesConsole({
  initialRows,
  exportYear,
  exportMonth,
}: {
  initialRows: FactureRow[];
  exportYear: number;
  exportMonth: number;
}) {
  const [q, setQ] = useState("");
  const [filterType, setFilterType] = useState<string>("tous");
  const [status, setStatus] = useState<string>("all");
  const [view, setView] = useState<"liste" | "calendrier">("liste");
  const [calMonth, setCalMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [filterMode, setFilterMode] = useState<"created" | "due">("due");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return initialRows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (filterType !== "tous" && docTypeFromRow(r) !== filterType) return false;
      if (qq) {
        const refOk = r.reference.toLowerCase().includes(qq);
        const clientOk = clientLabel(r).toLowerCase().includes(qq);
        if (!refOk && !clientOk) return false;
      }
      if (filterMode === "created") {
        if (!createdInRange(r.created_at, dateFrom || null, dateTo || null))
          return false;
      } else {
        if (!dueInRange(r.due_date, dateFrom || null, dateTo || null)) return false;
      }
      return true;
    });
  }, [initialRows, q, filterType, status, filterMode, dateFrom, dateTo]);

  const calendarCells = useMemo(() => {
    const y = calMonth.getFullYear();
    const m = calMonth.getMonth();
    const firstWeekdayMon0 = (new Date(y, m, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: ({ day: number } | null)[] = [];
    for (let i = 0; i < firstWeekdayMon0; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });

    const byDay = new Map<number, FactureRow[]>();
    for (const inv of filtered) {
      const p = parseYmd(inv.due_date);
      if (!p || p.y !== y || p.m !== m + 1) continue;
      const list = byDay.get(p.d) ?? [];
      list.push(inv);
      byDay.set(p.d, list);
    }

    return { cells, byDay };
  }, [calMonth, filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-white">Factures</h2>
          <p className="text-sm text-[var(--color-ops-muted)]">
            {initialRows.length} document(s) dans{" "}
            <code className="text-xs text-gray-500">ops_invoices</code> — facturation opérationnelle.
            Les <strong className="text-gray-300">devis</strong> du module métier sont sur{" "}
            <a href="/devis" className="text-emerald-400 underline">
              Devis
            </a>
            .
          </p>
          <p className="text-xs text-gray-500">
            Type « Devis / Avoir » : renseignez <code className="text-[11px]">metadata.doc_type</code>{" "}
            (<span className="italic">devis</span>, <span className="italic">avoir</span>, défaut{" "}
            <span className="italic">facture</span>).
          </p>
        </div>
        <ExportComptaButton year={exportYear} month={exportMonth} label="Exporter Excel (mois courant)" />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-ops-border)] bg-black/20 p-2">
        <button
          type="button"
          onClick={() => setView("liste")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
            view === "liste"
              ? "bg-emerald-500/20 text-emerald-300"
              : "text-gray-400 hover:bg-white/5"
          }`}
        >
          <List className="h-3.5 w-3.5" aria-hidden />
          Liste
        </button>
        <button
          type="button"
          onClick={() => setView("calendrier")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
            view === "calendrier"
              ? "bg-emerald-500/20 text-emerald-300"
              : "text-gray-400 hover:bg-white/5"
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
          Calendrier (échéances)
        </button>
      </div>

      <div className="grid gap-3 rounded-lg border border-[var(--color-ops-border)] bg-black/15 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <label className="relative flex min-w-0 flex-col gap-1 text-xs text-[var(--color-ops-muted)] xl:col-span-2">
          Recherche
          <Search className="pointer-events-none absolute left-3 top-[26px] h-4 w-4 text-gray-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Référence ou client…"
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 py-2 pl-9 pr-3 text-sm text-white placeholder:text-gray-600"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Type de document
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="tous">Tous types</option>
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {DOC_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Statut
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
          Filtre date sur
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as "created" | "due")}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="due">Échéance</option>
            <option value="created">Date d’émission</option>
          </select>
        </label>
        <div className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          <span>Période</span>
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="min-w-0 flex-1 rounded-md border border-[var(--color-ops-border)] bg-black/30 px-2 py-2 text-sm text-white"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-w-0 flex-1 rounded-md border border-[var(--color-ops-border)] bg-black/30 px-2 py-2 text-sm text-white"
            />
          </div>
        </div>
      </div>

      {view === "liste" ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-black/30 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ops-muted)]">
              <tr>
                <th className="px-4 py-3">N°</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Émission</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Total TTC</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-ops-border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-[var(--color-ops-muted)]"
                  >
                    Aucune facture ne correspond aux filtres.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const dt = docTypeFromRow(r);
                  const mailto = r.status === "overdue" ? relanceMailto(r) : null;
                  return (
                    <tr key={r.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 font-mono text-xs text-white">{r.reference}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-gray-300">
                          {DOC_LABEL[dt]}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-gray-200">
                        {clientLabel(r)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {new Date(r.created_at).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {r.due_date
                          ? new Date(r.due_date + "T12:00:00").toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-xs text-gray-200">
                          {STATUS_LABEL[r.status] ?? r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-white">
                        {formatEU(r.amount_ttc_cents)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => generateFacturePdf(r)}
                            className="inline-flex items-center justify-center rounded-md p-2 text-sky-400 hover:bg-sky-500/15"
                            title="Télécharger le PDF"
                          >
                            <FileDown className="h-4 w-4" aria-hidden />
                          </button>
                          {mailto ? (
                            <a
                              href={mailto}
                              className="inline-flex items-center justify-center rounded-md p-2 text-amber-400 hover:bg-amber-500/15"
                              title="Relance par e-mail"
                            >
                              <Mail className="h-4 w-4" aria-hidden />
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setCalMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                )
              }
              className="rounded-md border border-[var(--color-ops-border)] px-3 py-1.5 text-sm text-gray-200 hover:bg-white/5"
            >
              Mois précédent
            </button>
            <div className="text-center text-sm font-medium text-white">
              {calMonth.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
            </div>
            <button
              type="button"
              onClick={() =>
                setCalMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                )
              }
              className="rounded-md border border-[var(--color-ops-border)] px-3 py-1.5 text-sm text-gray-200 hover:bg-white/5"
            >
              Mois suivant
            </button>
          </div>

          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-border)] text-xs">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
              <div
                key={d}
                className="bg-black/40 px-2 py-2 text-center font-medium text-[var(--color-ops-muted)]"
              >
                {d}
              </div>
            ))}
            {calendarCells.cells.map((cell, idx) =>
              cell ? (
                <div
                  key={idx}
                  className="min-h-[100px] bg-[var(--color-ops-panel)] p-2 text-left"
                >
                  <div className="text-[11px] font-semibold text-gray-400">{cell.day}</div>
                  <ul className="mt-1 space-y-1">
                    {(calendarCells.byDay.get(cell.day) ?? []).map((inv) => (
                      <li
                        key={inv.id}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-tight ${
                          inv.status === "overdue"
                            ? "border-amber-500/60 bg-amber-500/15 text-amber-100"
                            : inv.status === "paid"
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                              : "border-white/10 bg-black/30 text-gray-200"
                        }`}
                      >
                        {inv.reference}{" "}
                        <span className="text-gray-400">
                          ({STATUS_LABEL[inv.status] ?? inv.status})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div key={idx} className="bg-black/25 p-2" />
              )
            )}
          </div>
          <p className="text-xs text-[var(--color-ops-muted)]">
            Les filtres ci-dessus s’appliquent au calendrier (échéances dans le mois affiché).
          </p>
        </div>
      )}
    </div>
  );
}
