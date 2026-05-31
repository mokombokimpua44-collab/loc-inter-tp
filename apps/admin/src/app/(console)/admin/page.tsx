import { createServiceSupabase, LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const admin = createServiceSupabase();
  let logs: { id: string; summary: string; event_type: string; created_at: string }[] =
    [];

  if (admin) {
    const { data } = await admin
      .from("assistant_chat_logs")
      .select("id, summary, event_type, created_at")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .order("created_at", { ascending: false })
      .limit(25);
    logs = data ?? [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-medium text-white">Admin & sécurité</h2>
        <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
          Journaux centralisés de l’assistant (service role). Les actions sensibles IA passent par
          validation humaine côté API.
        </p>
      </div>
      {!admin ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <code className="text-xs">SUPABASE_SERVICE_ROLE_KEY</code> manquant — journaux IA
          indisponibles en lecture directe.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-black/30 text-[var(--color-ops-muted)]">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Résumé</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center text-[var(--color-ops-muted)]">
                    Aucune entrée.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr
                    key={l.id}
                    className="border-t border-[var(--color-ops-border)] align-top"
                  >
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-gray-500">
                      {new Date(l.created_at).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-emerald-300/90">
                      {l.event_type}
                    </td>
                    <td className="px-3 py-2 text-gray-300">{l.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
