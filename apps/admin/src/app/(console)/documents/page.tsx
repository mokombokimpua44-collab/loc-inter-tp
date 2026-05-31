import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("ops_documents")
    .select("id, title, doc_type, storage_path, created_at")
    .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Documents</h2>
      <p className="text-sm text-[var(--color-ops-muted)]">
        Contrats, photos, PDF — chemins storage Supabase.
      </p>
      <ul className="space-y-2">
        {(rows ?? []).length === 0 ? (
          <li className="text-[var(--color-ops-muted)]">Aucun document indexé.</li>
        ) : (
          rows!.map((r) => (
            <li
              key={r.id}
              className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] px-4 py-3 text-sm"
            >
              <span className="text-white">{r.title}</span>
              <span className="ml-2 text-xs uppercase text-gray-500">{r.doc_type}</span>
              <div className="truncate text-xs text-gray-500">{r.storage_path ?? "—"}</div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
