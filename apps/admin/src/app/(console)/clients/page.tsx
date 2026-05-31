import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("business_clients")
    .select("id, name, company_name, email, phone, created_at")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Clients</h2>
      <p className="text-sm text-[var(--color-ops-muted)]">
        Fiches clients opérationnelles (hors comptes portail seuls).
      </p>
      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-black/30 text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-3 py-2">Nom</th>
              <th className="px-3 py-2">Société</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Créé</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-[var(--color-ops-muted)]">
                  Aucun client — créez-en depuis le CRM ou synchronisez vos imports.
                </td>
              </tr>
            ) : (
              rows!.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[var(--color-ops-border)] hover:bg-white/5"
                >
                  <td className="px-3 py-2 text-white">{r.name}</td>
                  <td className="px-3 py-2">{r.company_name ?? "—"}</td>
                  <td className="px-3 py-2 text-gray-400">
                    {[r.email, r.phone].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-gray-500">
                    {r.created_at
                      ? new Date(r.created_at).toLocaleDateString("fr-FR")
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
