import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatEUR } from "@/lib/constants";
import { loadQuoteByShareToken } from "@/lib/quotes/load-public";

export default async function DevisPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const row = await loadQuoteByShareToken(id, sp.t ?? null);
  if (!row) notFound();

  const { quote, tenantName } = row;
  const ai = quote.ai_payload as Record<string, unknown> | undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        {tenantName}
      </div>
      <h1 className="text-3xl font-bold mt-4 tracking-tight">
        {quote.title ?? "Devis"}
      </h1>
      <p className="text-muted-foreground mt-1">Réf. {quote.reference}</p>
      <div className="mt-8 rounded-xl border bg-card p-6 space-y-2">
        <p>
          <span className="text-muted-foreground">Client : </span>
          {quote.client_name ?? "—"}
        </p>
        {typeof ai?.city === "string" && (
          <p>
            <span className="text-muted-foreground">Ville : </span>
            {ai.city}
          </p>
        )}
        <p className="text-2xl font-semibold text-primary pt-4">
          Total TTC : {formatEUR(quote.amount_ttc_cents ?? 0)}
        </p>
      </div>
      {sp.t && (
        <div className="mt-8 flex flex-wrap gap-4">
          <Button asChild>
            <a
              href={`/api/devis/${id}/pdf?t=${encodeURIComponent(sp.t)}`}
              target="_blank"
              rel="noreferrer"
            >
              Télécharger PDF
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Accueil</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
