/** Agrégations mensuelles pour tableau de bord et exports (LOC INTER TP). */

export type MonthKey = `${number}-${string}`;

export function monthKeysEndingNow(count: number): MonthKey[] {
  const out: MonthKey[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    out.push(`${y}-${m}` as MonthKey);
  }
  return out;
}

export function toMonthKeyFromIso(iso: string): MonthKey {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}` as MonthKey;
}

export function toMonthKeyFromDateString(dateStr: string): MonthKey {
  const [y, m] = dateStr.slice(0, 10).split("-");
  return `${y}-${m}` as MonthKey;
}

export function labelFrMonth(monthKey: MonthKey): string {
  const [ys, ms] = monthKey.split("-");
  const d = new Date(Number(ys), Number(ms) - 1, 1);
  return d.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

export function centsToEuros(cents: number): number {
  return Math.round(cents) / 100;
}

export type OpsInvoiceRow = {
  status: string;
  amount_ttc_cents: number | null;
  updated_at: string;
};

export type OpsExpenseRow = {
  amount_ttc_cents: number | null;
  expense_date: string;
};

export function revenuePaidByMonth(
  invoices: OpsInvoiceRow[],
  months: MonthKey[]
): Record<MonthKey, number> {
  const init = Object.fromEntries(months.map((m) => [m, 0])) as Record<MonthKey, number>;
  for (const inv of invoices) {
    if (inv.status !== "paid") continue;
    const mk = toMonthKeyFromIso(inv.updated_at);
    if (months.includes(mk)) {
      init[mk] += inv.amount_ttc_cents ?? 0;
    }
  }
  return init;
}

export function expensesByMonth(
  expenses: OpsExpenseRow[],
  months: MonthKey[]
): Record<MonthKey, number> {
  const init = Object.fromEntries(months.map((m) => [m, 0])) as Record<MonthKey, number>;
  for (const ex of expenses) {
    const mk = toMonthKeyFromDateString(ex.expense_date);
    if (months.includes(mk)) {
      init[mk] += ex.amount_ttc_cents ?? 0;
    }
  }
  return init;
}

export function sumUnpaidInvoiceCents(
  invoices: Pick<OpsInvoiceRow, "status" | "amount_ttc_cents">[]
): number {
  const unpaid = new Set(["draft", "sent", "overdue"]);
  return invoices
    .filter((i) => unpaid.has(i.status))
    .reduce((s, i) => s + (i.amount_ttc_cents ?? 0), 0);
}

/** Répartition des dépenses pour camembert (montants en euros). */
export function expenseCategoriesPieData(
  rows: { category: string | null; amount_ttc_cents: number | null }[]
): { name: string; value: number }[] {
  const acc = new Map<string, number>();
  for (const r of rows) {
    const k = r.category?.trim() || "Non classé";
    acc.set(k, (acc.get(k) ?? 0) + (r.amount_ttc_cents ?? 0));
  }
  return [...acc.entries()]
    .map(([name, cents]) => ({ name, value: centsToEuros(cents) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
}
