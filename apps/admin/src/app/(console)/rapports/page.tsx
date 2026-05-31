import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import {
  RapportsConsole,
  type RapportExpenseRow,
  type RapportInvoiceRow,
} from "@/components/ops/rapports-console";
import { monthKeysEndingNow } from "@/lib/ops-financials";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const INVOICE_STATUSES = ["draft", "sent", "paid", "overdue", "cancelled"] as const;

export default async function RapportsPage() {
  const supabase = await createClient();

  const keys12 = monthKeysEndingNow(12);
  const [y, m] = keys12[0].split("-");
  const periodStart = new Date(Number(y), Number(m) - 1, 1, 0, 0, 0, 0);
  const expenseFromStr = `${y}-${m}-01`;

  const parallel = await Promise.all([
    supabase
      .from("business_clients")
      .select("*", { count: "exact", head: true })
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID),
    supabase
      .from("ops_invoices")
      .select(
        "id, status, amount_ttc_cents, updated_at, metadata, business_clients ( name, company_name )"
      )
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("updated_at", periodStart.toISOString()),
    supabase
      .from("ops_expenses")
      .select("amount_ttc_cents, expense_date, category")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("expense_date", expenseFromStr),
    ...INVOICE_STATUSES.map((status) =>
      supabase
        .from("ops_invoices")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
        .eq("status", status)
    ),
  ]);

  const [{ count: clientCount }, invRes, expRes, ...statusRes] = parallel;

  const statusCounts: Record<string, number> = {};
  INVOICE_STATUSES.forEach((st, i) => {
    statusCounts[st] = statusRes[i]?.count ?? 0;
  });

  const invoices: RapportInvoiceRow[] = (invRes.data ?? []).map((r) => {
    const bc = r.business_clients;
    const client = Array.isArray(bc) ? (bc[0] ?? null) : (bc ?? null);
    return {
      id: r.id,
      status: r.status,
      amount_ttc_cents: r.amount_ttc_cents,
      updated_at: r.updated_at,
      metadata: r.metadata as RapportInvoiceRow["metadata"],
      business_clients: client,
    };
  });

  const expenses: RapportExpenseRow[] = (expRes.data ?? []) as RapportExpenseRow[];

  return (
    <RapportsConsole
      invoices={invoices}
      expenses={expenses}
      statusCounts={statusCounts}
      clientCount={clientCount ?? 0}
    />
  );
}
