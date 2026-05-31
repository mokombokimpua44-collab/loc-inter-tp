import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Paiement annulé — LOC INTER TP",
};

export default function PaiementAnnulePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        Paiement non finalisé
      </h1>
      <p className="mt-3 text-muted-foreground">
        Vous avez quitté le paiement avant la confirmation. Aucun débit n’a été
        effectué.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild>
          <Link href="/">Retour à l’accueil</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/demo/engins-chat">Démo engins</Link>
        </Button>
      </div>
    </div>
  );
}
