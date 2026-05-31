import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { ExpenseCategoryPie } from "@/components/ops/expense-category-pie";
import { ExportComptaButton } from "@/components/ops/export-compta-button";
import { RecentInvoicesBlock } from "@/components/ops/recent-invoices-block";
import { RevenueExpensesChart } from "@/components/ops/revenue-expenses-chart";
import {
  centsToEuros,
  expenseCategoriesPieData,
  expensesByMonth,
  labelFrMonth,
  monthKeysEndingNow,
  revenuePaidByMonth,
  sumUnpaidInvoiceCents,
  type MonthKey,
  type OpsExpenseRow,
  type OpsInvoiceRow,
} from "@/lib/ops-financials";
import { AlertCircle, Clock, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatEUR(cents: number) {
  return centsToEuros(cents).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default async function OpsHomePage() {
  const supabase = await createClient();

  const periodStart = new Date();
  periodStart.setMonth(periodStart.getMonth() - 5);
  periodStart.setDate(1);
  periodStart.setHours(0, 0, 0, 0);
  const expenseFromStr = `${periodStart.getFullYear()}-${String(periodStart.getMonth() + 1).padStart(2, "0")}-01`;

  const [
    { count: clientCount },
    { count: quoteCount },
    { count: jobCount },
    { data: invoicesForChart },
    expensesRes,
    { data: allInvoices },
    toolsRes,
    expensesPieRes,
    recentInvRes,
  ] = await Promise.all([
    supabase
      .from("business_clients")
      .select("*", { count: "exact", head: true })
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("quotes")
      .select("*", { count: "exact", head: true })
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("job_sites")
      .select("*", { count: "exact", head: true })
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("ops_invoices")
      .select("status, amount_ttc_cents, updated_at")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("updated_at", periodStart.toISOString()),
    supabase
      .from("ops_expenses")
      .select("amount_ttc_cents, expense_date")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("expense_date", expenseFromStr),
    supabase
      .from("ops_invoices")
      .select("status, amount_ttc_cents")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("tools")
      .select("stock_units, stock_minimum")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("ops_expenses")
      .select("category, amount_ttc_cents")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("ops_invoices")
      .select("id, reference, status, amount_ttc_cents, created_at")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const expensesForChart = expensesRes.error ? [] : (expensesRes.data ?? []);
  const toolsStock = toolsRes.error ? [] : (toolsRes.data ?? []);
  const pieData = expenseCategoriesPieData(
    expensesPieRes.error ? [] : (expensesPieRes.data ?? [])
  );
  const recentInvoices = recentInvRes.data ?? [];

  const months = monthKeysEndingNow(6);
  const revMap = revenuePaidByMonth(
    (invoicesForChart ?? []) as OpsInvoiceRow[],
    months
  );
  const expMap = expensesByMonth(
    (expensesForChart ?? []) as OpsExpenseRow[],
    months
  );

  const chartData = months.map((mk: MonthKey) => ({
    mois: labelFrMonth(mk),
    ca: centsToEuros(revMap[mk] ?? 0),
    depenses: centsToEuros(expMap[mk] ?? 0),
  }));

  const unpaidTotal = sumUnpaidInvoiceCents((allInvoices ?? []) as OpsInvoiceRow[]);

  const currentMonthKey = months[months.length - 1];
  const soldeMoisCents =
    (revMap[currentMonthKey] ?? 0) - (expMap[currentMonthKey] ?? 0);

  const ruptures =
    (toolsStock ?? []).filter((t) => t.stock_units < t.stock_minimum).length ?? 0;

  const overdueCount = (allInvoices ?? []).filter((i) => i.status === "overdue").length;
  const sentCount = (allInvoices ?? []).filter((i) => i.status === "sent").length;

  const now = new Date();

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-semibold text-white">Vue opérationnelle</h2>
        <p className="mt-1 max-w-2xl text-sm text-[var(--color-ops-muted)]">
          Vue d’ensemble de l’activité — pilotage financier et opérationnel.
        </p>
      </div>

      {(overdueCount > 0 || sentCount > 0 || ruptures > 0) && (
        <div className="flex flex-wrap gap-3">
          {overdueCount > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden />
              <span className="text-sm font-medium text-red-300">
                {overdueCount} facture(s) en retard — relance recommandée
              </span>
            </div>
          )}
          {sentCount > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-2.5">
              <Clock className="h-4 w-4 shrink-0 text-amber-400" aria-hidden />
              <span className="text-sm font-medium text-amber-200">
                {sentCount} facture(s) envoyée(s), en attente de règlement
              </span>
            </div>
          )}
          {ruptures > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-orange-500/25 bg-orange-500/10 px-4 py-2.5">
              <Package className="h-4 w-4 shrink-0 text-orange-400" aria-hidden />
              <span className="text-sm font-medium text-orange-200">
                {ruptures} matériel(s) sous le stock minimum
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="text-xs uppercase tracking-wide text-amber-200/90">
            Factures impayées (estimation)
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">
            {formatEUR(unpaidTotal)} €
          </div>
          <div className="mt-1 text-xs text-amber-100/70">
            Statuts : brouillon, envoyée, en retard
          </div>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            soldeMoisCents >= 0
              ? "border-emerald-500/35 bg-emerald-500/10"
              : "border-rose-500/35 bg-rose-500/10"
          }`}
        >
          <div
            className={`text-xs uppercase tracking-wide ${
              soldeMoisCents >= 0 ? "text-emerald-200/90" : "text-rose-200/90"
            }`}
          >
            Solde du mois en cours
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">
            {formatEUR(soldeMoisCents)} €
          </div>
          <div className="mt-1 text-xs text-gray-400">
            CA encaissé (factures payées, mois calendaire) − dépenses du mois
          </div>
        </div>
        <div className="rounded-lg border border-orange-500/35 bg-orange-500/10 p-4">
          <div className="text-xs uppercase tracking-wide text-orange-200/90">
            Produits sous le stock minimum
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">{ruptures}</div>
          <div className="mt-1 text-xs text-orange-100/70">
            Unités disponibles &lt; seuil configuré (catalogue)
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-ops-muted)]">
            Export comptable
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Factures créées et dépenses du mois dans un fichier Excel.
          </p>
          <div className="mt-3">
            <ExportComptaButton
              year={now.getFullYear()}
              month={now.getMonth() + 1}
              label="Télécharger le mois courant"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-medium text-white">
              Santé financière (6 derniers mois)
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-[var(--color-ops-muted)]">
              Comparaison du chiffre d’affaires encaissé (factures passées en « Payée » sur la
              période) et des dépenses enregistrées par mois calendaire.
            </p>
          </div>
        </div>
        <div className="mt-6">
          <RevenueExpensesChart data={chartData} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">
            Dépenses par catégorie (toutes périodes)
          </h3>
          <ExpenseCategoryPie data={pieData} />
        </div>
        <RecentInvoicesBlock rows={recentInvoices} />
      </div>

      <div>
        <h3 className="text-sm font-medium uppercase tracking-wide text-[var(--color-ops-muted)]">
          Activité
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Clients CRM", value: clientCount ?? "—", hint: "Profils métier" },
            { label: "Devis", value: quoteCount ?? "—", hint: "Tous statuts" },
            { label: "Chantiers", value: jobCount ?? "—", hint: "Suivi chantier" },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] p-4"
            >
              <div className="text-xs uppercase tracking-wide text-[var(--color-ops-muted)]">
                {c.label}
              </div>
              <div className="mt-2 text-3xl font-semibold text-white">{c.value}</div>
              <div className="mt-1 text-xs text-gray-500">{c.hint}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
