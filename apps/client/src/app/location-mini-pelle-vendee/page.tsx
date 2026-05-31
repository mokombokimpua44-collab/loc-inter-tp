import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPinned, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Location mini‑pelle Vendée — LOC INTER TP",
  description:
    "Location de mini‑pelles en Vendée : disponibilité, conseils, livraison possible. Dites ville, dates, largeur d’accès et profondeur visée.",
};

const highlights = [
  {
    title: "Le bon gabarit",
    icon: CheckCircle2,
    text: "Largeur d’accès, profondeur, terrain : on vous oriente vers la mini‑pelle adaptée.",
  },
  {
    title: "Zone Vendée",
    icon: MapPinned,
    text: "La Roche-sur-Yon, Les Sables-d’Olonne, Challans et alentours.",
  },
  {
    title: "Livraison possible",
    icon: Truck,
    text: "Créneaux clairs, coordination avec le chantier.",
  },
];

export default function LocationMiniPelleVendeePage() {
  const prefill = encodeURIComponent(
    "Je cherche une mini‑pelle en Vendée. Ville: … Dates: … Accès (largeur): … Profondeur: …"
  );
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-primary">
        LOC INTER TP — Vendée
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Location de mini‑pelle en Vendée
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Pour une mini‑pelle (terrassement, tranchées), les points clés sont{" "}
        <strong>la ville</strong>, <strong>les dates</strong> et{" "}
        <strong>l’accès</strong> (largeur, pente). L’assistant vous aide à
        cadrer la demande rapidement.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" variant="cta">
          <Link href={`/location-mini-pelle-vendee?chat=1&msg=${prefill}`}>
            Demander une disponibilité
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/catalogue?category=btp&q=mini-pelle">
            Voir les mini‑pelles
          </Link>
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
            <CardTitle className="text-base">
              Informations utiles à fournir
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <ul className="space-y-2">
              <li>- Ville / code postal</li>
              <li>- Dates (ou durée) + horaires</li>
              <li>- Largeur d’accès / contraintes (portail, escaliers)</li>
              <li>- Profondeur / type de sol (si connu)</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Alternatives si urgence
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Si c’est urgent, utilisez l’assistant puis basculez sur le contact
            (téléphone/email) pour verrouiller un créneau.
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

