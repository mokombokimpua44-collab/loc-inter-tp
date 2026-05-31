import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import type { FactureRow } from "@/components/ops/factures-console";
import { FacturesConsole } from "@/components/ops/factures-console";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function FacturesPage() {
  const supabase = await createClient();
  const { data: raw } = await supabase
    .from("ops_invoices")
    .select(
      "id, reference, status, amount_ttc_cents, due_date, created_at, metadata, business_clients ( name, company_name, email )"
    )
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(500);

  const rows: FactureRow[] = (raw ?? []).map((r) => {
    const bc = r.business_clients;
    const client =
      Array.isArray(bc) ? (bc[0] ?? null) : (bc ?? null);
    return {
      id: r.id,
      reference: r.reference,
      status: r.status,
      amount_ttc_cents: r.amount_ttc_cents,
      due_date: r.due_date,
      created_at: r.created_at,
      metadata: r.metadata as FactureRow["metadata"],
      business_clients: client,
    };
  });

  const now = new Date();

  return (
    <FacturesConsole
      initialRows={rows}
      exportYear={now.getFullYear()}
      exportMonth={now.getMonth() + 1}
    />
  );
}
