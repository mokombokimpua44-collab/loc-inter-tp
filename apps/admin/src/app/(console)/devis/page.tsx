import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DevisPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("quotes")
    .select("id, reference, title, client_name, status, amount_ttc_cents, created_at")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(80);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Devis</h2>
      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-black/30 text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-3 py-2">Réf.</th>
              <th className="px-3 py-2">Intitulé</th>
              <th className="px-3 py-2">Client</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Montant TTC</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-[var(--color-ops-muted)]">
                  Aucun devis pour ce tenant.
                </td>
              </tr>
            ) : (
              rows!.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[var(--color-ops-border)] hover:bg-white/5"
                >
                  <td className="px-3 py-2 font-mono text-xs text-emerald-300/90">
                    {r.reference}
                  </td>
                  <td className="px-3 py-2 text-white">{r.title ?? "—"}</td>
                  <td className="px-3 py-2">{r.client_name ?? "—"}</td>
                  <td className="px-3 py-2 capitalize">{r.status}</td>
                  <td className="px-3 py-2">
                    {typeof r.amount_ttc_cents === "number"
                      ? `${(r.amount_ttc_cents / 100).toFixed(2)} €`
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
