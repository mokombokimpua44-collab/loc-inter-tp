import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PlanificationPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("planner_events")
    .select("id, title, starts_at, ends_at, job_site_id")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("starts_at", { ascending: true })
    .limit(40);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Planification</h2>
      <ul className="space-y-2">
        {(rows ?? []).length === 0 ? (
          <li className="text-[var(--color-ops-muted)]">Aucun événement planifié.</li>
        ) : (
          rows!.map((r) => (
            <li
              key={r.id}
              className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] px-4 py-3"
            >
              <div className="font-medium text-white">{r.title}</div>
              <div className="text-xs text-gray-500">
                {new Date(r.starts_at).toLocaleString("fr-FR")} →{" "}
                {new Date(r.ends_at).toLocaleString("fr-FR")}
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
