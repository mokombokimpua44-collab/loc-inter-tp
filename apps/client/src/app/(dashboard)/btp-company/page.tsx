import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function BtpCompanyDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Vue entreprise BTP</h1>
        <p className="max-w-2xl text-muted-foreground">
          Squelette de navigation : entreprises, certifications et liens vers les données seed
          (`btp_enterprises`). Les métriques ci‑dessous sont des placeholders.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Entreprises seed</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">100</p>
          <p className="mt-1 text-xs text-muted-foreground">SIRET, zones, certifications (JSON)</p>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">API recherche</p>
          <p className="mt-2 text-sm text-foreground">
            Essayez{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">GET /api/search?q=nacelle</code>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="cta">
          <Link href="/catalogue">Catalogue public</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/rental-company">Vue loueur</Link>
        </Button>
      </div>
    </div>
  );
}
