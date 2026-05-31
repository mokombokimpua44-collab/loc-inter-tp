import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TachesPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("ops_tasks")
    .select("id, title, status, due_at")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("due_at", { ascending: true, nullsFirst: false })
    .limit(80);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Tâches</h2>
      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/30 text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-3 py-2">Titre</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Échéance</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-8 text-center text-[var(--color-ops-muted)]">
                  Aucune tâche.
                </td>
              </tr>
            ) : (
              rows!.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[var(--color-ops-border)] hover:bg-white/5"
                >
                  <td className="px-3 py-2 text-white">{r.title}</td>
                  <td className="px-3 py-2 capitalize">{r.status}</td>
                  <td className="px-3 py-2 text-gray-400">
                    {r.due_at
                      ? new Date(r.due_at).toLocaleString("fr-FR")
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
