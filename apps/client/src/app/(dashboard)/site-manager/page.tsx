import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SiteManagerDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Chantier & site</h1>
        <p className="max-w-2xl text-muted-foreground">
          Vue squelette pour le chef de chantier : journaux, privé vs public, liens vers les entités
          `private_sites` et `public_tenders` du schéma démo.
        </p>
      </header>
      <ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">
        <li>30 chantiers privés seedés (codes PRIV-…)</li>
        <li>20 appels d’offres publics mockés</li>
      </ul>
      <Button asChild variant="outline">
        <Link href="/btp-company">Retour entreprise BTP</Link>
      </Button>
    </div>
  );
}
