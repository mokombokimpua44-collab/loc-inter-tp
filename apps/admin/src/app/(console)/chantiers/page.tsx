import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ChantiersPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("job_sites")
    .select("id, name, address, status, priority, updated_at")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("updated_at", { ascending: false })
    .limit(80);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Chantiers</h2>
      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-black/30 text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-3 py-2">Nom</th>
              <th className="px-3 py-2">Adresse</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Priorité</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-[var(--color-ops-muted)]">
                  Aucun chantier.
                </td>
              </tr>
            ) : (
              rows!.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[var(--color-ops-border)] hover:bg-white/5"
                >
                  <td className="px-3 py-2 text-white">{r.name}</td>
                  <td className="px-3 py-2 text-gray-400">{r.address ?? "—"}</td>
                  <td className="px-3 py-2 capitalize">{r.status}</td>
                  <td className="px-3 py-2 capitalize">{r.priority}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
