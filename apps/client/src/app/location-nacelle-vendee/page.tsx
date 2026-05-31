import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, MapPinned, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Location nacelle Vendée — LOC INTER TP",
  description:
    "Location de nacelles en Vendée : conseil pro, disponibilité rapide, livraison possible. Décrivez votre besoin et recevez une réponse claire.",
};

const highlights = [
  {
    title: "Réponse rapide",
    icon: Clock,
    text: "Décrivez hauteur, déport, ville et dates. On vous oriente vers le bon modèle.",
  },
  {
    title: "Zone Vendée",
    icon: MapPinned,
    text: "La Roche-sur-Yon, Les Sables-d’Olonne, Challans et alentours.",
  },
  {
    title: "Parcours pro",
    icon: ShieldCheck,
    text: "Catalogue en ligne + assistant + relais conseiller si besoin.",
  },
];

export default function LocationNacelleVendeePage() {
  const prefill = encodeURIComponent("Je cherche une nacelle en Vendée. Ville: … Dates: … Hauteur: …");
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-primary">
        LOC INTER TP — Vendée
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Location de nacelle en Vendée
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Besoin d’une nacelle (élévatrice) pour un chantier ? Dites-nous{" "}
        <strong>la ville</strong>, <strong>les dates</strong> et la{" "}
        <strong>hauteur</strong> visée. L’assistant vous aide à cadrer la demande
        et un conseiller peut prendre le relais.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" variant="cta">
          <Link href={`/location-nacelle-vendee?chat=1&msg=${prefill}`}>
            Demander une disponibilité
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/catalogue?category=btp&q=nacelle">Voir les nacelles</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/contact">Demander un devis</Link>
        </Button>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {highlights.map((h) => (
          <Card key={h.title} className="border-primary/10">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <h.icon className="size-4 text-primary" aria-hidden />
                {h.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {h.text}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pour une réponse précise</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <ul className="space-y-2">
              <li>- Ville / code postal</li>
              <li>- Dates (ou durée) + créneaux</li>
              <li>- Hauteur et déport (si vous les avez)</li>
              <li>- Contraintes d’accès (portail, pente, sol, intérieur/extérieur)</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Besoin d’un conseil ?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Commencez via l’assistant. S’il manque une info ou si la demande est
            urgente, un conseiller prend le relais (téléphone ou email).
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/services">Voir nos services</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/chat">Vue plein écran</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

