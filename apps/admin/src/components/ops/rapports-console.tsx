"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FileText, Receipt, TrendingDown, TrendingUp, Users } from "lucide-react";
import {
  centsToEuros,
  expenseCategoriesPieData,
  expensesByMonth,
  labelFrMonth,
  monthKeysEndingNow,
  revenuePaidByMonth,
  toMonthKeyFromIso,
  toMonthKeyFromDateString,
  type MonthKey,
  type OpsExpenseRow,
  type OpsInvoiceRow,
} from "@/lib/ops-financials";

const GOLD = "#D4A843";
const COLORS = [GOLD, "#34d399", "#60a5fa", "#a78bfa", "#f87171", "#fb923c"];

const STATUS_LABEL: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
  overdue: "En retard",
  cancelled: "Annulée",
};

export type RapportInvoiceRow = OpsInvoiceRow & {
  id?: string;
  metadata?: Record<string, unknown> | null;
  business_clients?: { name: string; company_name: string | null } | null;
};

export type RapportExpenseRow = OpsExpenseRow & {
  category: string | null;
};

function clientName(inv: RapportInvoiceRow): string {
  const meta = inv.metadata && typeof inv.metadata === "object" ? inv.metadata : null;
  const cn = meta && typeof meta.client_nom === "string" ? meta.client_nom.trim() : "";
  if (cn) return cn;
  const bc = inv.business_clients;
  if (!bc) return "Client inconnu";
  return (bc.company_name?.trim() || bc.name?.trim() || "Client inconnu") as string;
}

function inMonthKeys(iso: string, keys: MonthKey[]) {
  const mk = toMonthKeyFromIso(iso);
  return keys.includes(mk);
}

function inMonthKeysExpense(dateStr: string, keys: MonthKey[]) {
  const mk = toMonthKeyFromDateString(dateStr);
  return keys.includes(mk);
}

export function RapportsConsole({
  invoices,
  expenses,
  statusCounts,
  clientCount,
}: {
  invoices: RapportInvoiceRow[];
  expenses: RapportExpenseRow[];
  /** Comptage factures par statut (toutes périodes). */
  statusCounts: Record<string, number>;
  clientCount: number;
}) {
  const [periode, setPeriode] = useState<"3" | "6" | "12">("6");
  const monthsN = Number(periode) as 3 | 6 | 12;
  const monthKeys = useMemo(() => monthKeysEndingNow(monthsN), [monthsN]);

  const chartRows = useMemo(() => {
    const revMap = revenuePaidByMonth(
      invoices as OpsInvoiceRow[],
      monthKeys
    );
    const expMap = expensesByMonth(expenses as OpsExpenseRow[], monthKeys);
    return monthKeys.map((mk) => {
      const rev = centsToEuros(revMap[mk] ?? 0);
      const dep = centsToEuros(expMap[mk] ?? 0);
      return {
        mois: labelFrMonth(mk),
        Revenus: Math.round(rev * 100) / 100,
        Dépenses: Math.round(dep * 100) / 100,
        Bénéfice: Math.round((rev - dep) * 100) / 100,
      };
    });
  }, [invoices, expenses, monthKeys]);

  const totals = useMemo(() => {
    const tr = chartRows.reduce((s, r) => s + r.Revenus, 0);
    const td = chartRows.reduce((s, r) => s + r.Dépenses, 0);
    return { revenue: tr, expense: td, benefice: tr - td };
  }, [chartRows]);

  const expensesInPeriod = useMemo(() => {
    return expenses.filter((e) =>
      inMonthKeysExpense(e.expense_date, monthKeys)
    );
  }, [expenses, monthKeys]);

  const depCatData = useMemo(() => {
    const rows = expensesInPeriod.map((e) => ({
      category: e.category,
      amount_ttc_cents: e.amount_ttc_cents,
    }));
    return expenseCategoriesPieData(rows);
  }, [expensesInPeriod]);

  const totalExpensePeriod = depCatData.reduce((s, x) => s + x.value, 0);

  const topClients = useMemo(() => {
    const paid = invoices.filter(
      (i) =>
        i.status === "paid" &&
        inMonthKeys(i.updated_at, monthKeys)
    );
    const m = new Map<string, number>();
    for (const inv of paid) {
      const name = clientName(inv);
      const cents = inv.amount_ttc_cents ?? 0;
      m.set(name, (m.get(name) ?? 0) + cents);
    }
    return [...m.entries()]
      .map(([nom, cents]) => ({ nom, euros: centsToEuros(cents) }))
      .sort((a, b) => b.euros - a.euros)
      .slice(0, 5);
  }, [invoices, monthKeys]);

  const statutData = useMemo(() => {
    return Object.entries(statusCounts)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [statusCounts]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Rapports</h2>
          <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
            Analyse financière (factures opérationnelles, dépenses CRM — Supabase).
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Période
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value as "3" | "6" | "12")}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="3">3 derniers mois</option>
            <option value="6">6 derniers mois</option>
            <option value="12">12 derniers mois</option>
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-xs text-amber-200/90">
            <TrendingUp className="h-4 w-4" aria-hidden />
            Revenus (période)
          </div>
          <div className="mt-2 text-xl font-bold text-white">
            {totals.revenue.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €
          </div>
        </div>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
          <div className="flex items-center gap-2 text-xs text-rose-200/90">
            <TrendingDown className="h-4 w-4" aria-hidden />
            Dépenses (période)
          </div>
          <div className="mt-2 text-xl font-bold text-white">
            {totals.expense.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €
          </div>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            totals.benefice >= 0
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-red-500/30 bg-red-500/10"
          }`}
        >
          <div className="flex items-center gap-2 text-xs text-gray-300">
            <FileText className="h-4 w-4" aria-hidden />
            Bénéfice net
          </div>
          <div className="mt-2 text-xl font-bold text-white">
            {totals.benefice.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €
          </div>
        </div>
        <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-4">
          <div className="flex items-center gap-2 text-xs text-sky-200/90">
            <Users className="h-4 w-4" aria-hidden />
            Clients CRM
          </div>
          <div className="mt-2 text-xl font-bold text-white">{clientCount}</div>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-5">
        <h3 className="mb-4 text-sm font-semibold text-white">
          Revenus, dépenses &amp; bénéfice mensuel
        </h3>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartRows} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="mois" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <YAxis
                tick={{ fill: "#9ca3af", fontSize: 11 }}
                tickFormatter={(v) => `${v.toLocaleString("fr-FR")} €`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 8,
                }}
                formatter={(v: number) =>
                  `${v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Revenus" fill={GOLD} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Dépenses" fill="#f87171" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Bénéfice" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <Receipt className="h-4 w-4 text-gray-400" aria-hidden />
            Dépenses par catégorie (période)
          </h3>
          {depCatData.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-ops-muted)]">
              Aucune dépense sur la période.
            </p>
          ) : (
            <div className="space-y-3">
              {depCatData.map((item, i) => {
                const pct =
                  totalExpensePeriod > 0 ? (item.value / totalExpensePeriod) * 100 : 0;
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="capitalize text-gray-400">{item.name}</span>
                      <span className="font-medium text-white">
                        {item.value.toLocaleString("fr-FR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        € ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">Top clients (CA encaissé, période)</h3>
          {topClients.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-ops-muted)]">
              Aucune facture payée sur la période.
            </p>
          ) : (
            <div className="space-y-3">
              {topClients.map((row, i) => (
                <div key={row.nom} className="flex items-center gap-3">
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      background: `${COLORS[i % COLORS.length]}25`,
                      color: COLORS[i % COLORS.length],
                    }}
                  >
                    {i + 1}
                  </div>
                  <p className="min-w-0 flex-1 truncate text-sm text-white">{row.nom}</p>
                  <span className="text-sm font-semibold text-emerald-300">
                    {row.euros.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    €
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-5">
        <h3 className="mb-4 text-sm font-semibold text-white">
          Répartition des factures par statut (toutes périodes)
        </h3>
        <div className="flex flex-wrap gap-3">
          {statutData.length === 0 ? (
            <p className="text-sm text-[var(--color-ops-muted)]">Aucune facture.</p>
          ) : (
            statutData.map(([st, count], i) => (
              <div
                key={st}
                className="flex items-center gap-2 rounded-lg bg-black/25 px-4 py-2.5"
              >
                <div
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                <span className="text-sm text-gray-400">
                  {STATUS_LABEL[st] ?? st}
                </span>
                <span className="text-sm font-bold text-white">{count}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
