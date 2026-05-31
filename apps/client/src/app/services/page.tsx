import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, MapPinned, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Services — LOCINTER.TP",
  description: "Location BTP, livraison, accompagnement chantier et devis rapide.",
};

const items = [
  {
    title: "Location matériel BTP & chantier",
    icon: CheckCircle2,
    points: ["Matériel pro prêt à l’emploi", "Conseil sur le bon choix", "Durées flexibles"],
  },
  {
    title: "Livraison & enlèvement",
    icon: MapPinned,
    points: ["Zone Vendée", "Créneaux clairs", "Coordination avec chantier"],
  },
  {
    title: "Devis rapide & réactivité",
    icon: Clock,
    points: ["Réponse rapide", "Devis détaillé", "Validation simple"],
  },
  {
    title: "Sécurité & conformité",
    icon: ShieldCheck,
    points: ["Traçabilité", "Accès interne isolé", "Données tenant-safe"],
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-primary">LOCINTER.TP</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Services</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Une offre simple : du matériel fiable, de la disponibilité, et un parcours clair (catalogue, contact,
        devis). L’assistant chat vous aide à cadrer votre besoin rapidement.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <Card key={it.title} className="border-primary/10">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <it.icon className="size-4 text-primary" aria-hidden />
                {it.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <ul className="space-y-2">
                {it.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-1 size-1.5 rounded-full bg-primary/70" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/catalogue">Voir le catalogue</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/chat">Parler à l’assistant</Link>
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link href="/contact">Demander un devis</Link>
        </Button>
      </div>
    </div>
  );
}

