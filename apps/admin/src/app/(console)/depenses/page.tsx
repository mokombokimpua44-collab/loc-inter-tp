import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import type { DepenseRow } from "@/components/ops/depenses-console";
import { DepensesConsole } from "@/components/ops/depenses-console";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DepensesPage() {
  const supabase = await createClient();
  const res = await supabase
    .from("ops_expenses")
    .select("id, label, status, amount_ttc_cents, expense_date, category, created_at, metadata")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("expense_date", { ascending: false })
    .limit(500);

  const rows = res.error ? [] : (res.data ?? []);

  const now = new Date();

  return (
    <DepensesConsole
      initialRows={rows as DepenseRow[]}
      exportYear={now.getFullYear()}
      exportMonth={now.getMonth() + 1}
    />
  );
}
