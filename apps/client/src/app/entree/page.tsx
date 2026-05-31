import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Bienvenue — LOCINTER.TP",
  description: "Choisissez votre espace : client ou équipe / partenaire.",
  robots: { index: true, follow: true },
};

export default function EntreePage() {
  const internalBase =
    process.env.NEXT_PUBLIC_INTERNAL_APP_URL?.replace(/\/$/, "") ?? "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:py-24">
      <p className="text-center text-sm font-medium uppercase tracking-wide text-primary">
        LOCINTER.TP
      </p>
      <h1 className="mt-3 text-center text-3xl font-bold tracking-tight sm:text-4xl">
        Comment pouvons-nous vous aider ?
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-center text-muted-foreground">
        Sélectionnez votre profil pour accéder au bon parcours : catalogue et assistant pour les
        clients, console opérations pour l’équipe et les partenaires.
      </p>

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Bot className="size-7" aria-hidden />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Client & visiteur</h2>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">
            Catalogue, assistant commercial, devis et contact — parcours public optimisé mobile.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild size="lg" className="w-full gap-2">
              <Link href="/chat">
                Ouvrir l’assistant chat
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/catalogue">Voir le catalogue</Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-foreground">
            <Building2 className="size-7" aria-hidden />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Équipe & partenaires</h2>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">
            Console interne : clients, devis, factures, assistant IA opérationnel et validations.
            Accès réservé aux comptes autorisés.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild size="lg" variant="secondary" className="w-full gap-2">
              <Link href={internalBase ? `${internalBase}/login` : "/login?next=/dashboard/pro"}>
                Connexion équipe
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              {internalBase
                ? `La console s’ouvre sur le domaine dédié (variable NEXT_PUBLIC_INTERNAL_APP_URL).`
                : `En développement, utilisez la console sur le port 3001 ou définissez NEXT_PUBLIC_INTERNAL_APP_URL.`}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-10 text-center text-sm text-muted-foreground">
        <Link href="/" className="text-primary underline underline-offset-4">
          Retour à l’accueil
        </Link>
      </p>
    </div>
  );
}
