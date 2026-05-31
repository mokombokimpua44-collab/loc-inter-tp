import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import type { ProduitRow } from "@/components/ops/produits-console";
import { ProduitsConsole } from "@/components/ops/produits-console";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProduitsPage() {
  const supabase = await createClient();
  const res = await supabase
    .from("tools")
    .select(
      "id, slug, title, category, subcategory, price_per_day_cents, specs, stock_units, stock_minimum, stock_status"
    )
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("title")
    .limit(500);

  if (res.error) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
        Impossible de charger le catalogue : {res.error.message}
      </div>
    );
  }

  const rows: ProduitRow[] = (res.data ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    category: r.category,
    subcategory: r.subcategory,
    price_per_day_cents: r.price_per_day_cents,
    specs: (r.specs as Record<string, string>) ?? {},
    stock_units: r.stock_units ?? 1,
    stock_minimum: r.stock_minimum ?? 1,
    stock_status: r.stock_status,
  }));

  /** URL du site catalogue (souvent `NEXT_PUBLIC_SITE_URL` du client, ex. http://localhost:3000). */
  const catalogueBaseUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? null;

  return (
    <ProduitsConsole initialRows={rows} catalogueBaseUrl={catalogueBaseUrl} />
  );
}
