import Link from "next/link";
import { FileText } from "lucide-react";

const STATUS_FR: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
  overdue: "En retard",
  cancelled: "Annulée",
};

export type RecentInvoiceRow = {
  id: string;
  reference: string;
  status: string;
  amount_ttc_cents: number | null;
  created_at: string;
};

export function RecentInvoicesBlock({ rows }: { rows: RecentInvoiceRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)]">
      <div className="flex items-center justify-between border-b border-[var(--color-ops-border)] px-5 py-4">
        <h3 className="text-sm font-semibold text-white">Dernières factures</h3>
        <Link
          href="/factures"
          className="text-xs text-emerald-400 hover:underline"
        >
          Voir tout
        </Link>
      </div>
      <div className="divide-y divide-[var(--color-ops-border)]">
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--color-ops-muted)]">
            Aucune facture
          </p>
        ) : (
          rows.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15">
                  <FileText className="h-4 w-4 text-emerald-400" aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{f.reference}</p>
                  <p className="text-xs text-gray-500">
                    {f.created_at
                      ? new Date(f.created_at).toLocaleDateString("fr-FR")
                      : "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-xs text-gray-300">
                  {STATUS_FR[f.status] ?? f.status}
                </span>
                <span className="text-sm font-semibold text-white">
                  {((f.amount_ttc_cents ?? 0) / 100).toLocaleString("fr-FR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  €
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
