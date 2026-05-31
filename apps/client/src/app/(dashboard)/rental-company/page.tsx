import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RentalCompanyDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Loueur & parc</h1>
        <p className="max-w-2xl text-muted-foreground">
          Squelette pour la gestion du parc : 400 équipements de démo (`btp_skeleton.rental_equipment`) avec
          statut de stock et prix indicatif.
        </p>
      </header>
      <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-6 text-sm text-foreground">
        <p className="font-semibold">Réservation mock</p>
        <p className="mt-2 text-muted-foreground">
          POST <code className="rounded bg-background px-1">/api/reserve</code> avec un corps JSON
          minimal (voir réponse d’exemple).
        </p>
      </div>
      <Button asChild>
        <Link href="/catalogue">Voir le catalogue réel</Link>
      </Button>
    </div>
  );
}
