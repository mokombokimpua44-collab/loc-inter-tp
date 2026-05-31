import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import type { LocationRow } from "@/components/ops/locations-console";
import { LocationsConsole } from "@/components/ops/locations-console";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ToolEmbed = { title: string | null; location_city: string | null } | null;
type ProfileEmbed = { full_name: string | null } | null;

export default async function LocationsPage() {
  const supabase = await createClient();
  const { data: raw, error } = await supabase
    .from("reservations")
    .select(
      "id, start_date, end_date, status, amount_ttc_cents, created_at, tools ( title, location_city ), profiles ( full_name )"
    )
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(400);

  if (error) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
        Impossible de charger les réservations : {error.message}
      </div>
    );
  }

  const rows: LocationRow[] = (raw ?? []).map((r) => {
    const t = r.tools as ToolEmbed | ToolEmbed[] | undefined;
    const tool = Array.isArray(t) ? t[0] : t ?? null;
    const p = r.profiles as ProfileEmbed | ProfileEmbed[] | undefined;
    const prof = Array.isArray(p) ? p[0] : p ?? null;
    return {
      id: r.id,
      start_date: r.start_date,
      end_date: r.end_date,
      status: r.status,
      amount_ttc_cents: r.amount_ttc_cents,
      created_at: r.created_at,
      tool_title: tool?.title ?? "—",
      client_name: prof?.full_name?.trim() || "—",
      chantier: tool?.location_city?.trim() || null,
    };
  });

  return <LocationsConsole initialRows={rows} />;
}
