import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Paiement confirmé — LOC INTER TP",
};

type Props = {
  searchParams: Promise<{ session_id?: string }>;
};

export default async function PaiementReussiPage({ searchParams }: Props) {
  const sp = await searchParams;
  const sessionId = sp.session_id;

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        Paiement enregistré
      </h1>
      <p className="mt-3 text-muted-foreground">
        Merci pour votre commande. Vous recevrez une confirmation par e-mail si
        l’adresse a été fournie à Stripe.
      </p>
      {sessionId ? (
        <p className="mt-6 break-all font-mono text-xs text-muted-foreground">
          Référence session : {sessionId}
        </p>
      ) : null}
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
