import Link from "next/link";
import { ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { AgencyMap } from "@/components/agency-map";
import {
  DecorativeHeroCollage,
  DecorativePhotoGallery,
  DecorativePhotoStrip,
} from "@/components/decorative-photos";
import { SearchBar } from "@/components/search-bar";
import { ToolCard } from "@/components/tool-card";
import { LandingRegional } from "@/components/vendee/landing-regional";
import { Button } from "@/components/ui/button";
import { listAgencies } from "@/lib/data/agencies";
import { getFeaturedTools } from "@/lib/data/tools";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { VENDEE_HUB_CITY, VENDEE_REGION_NAME } from "@/lib/vendee/constants";

export default async function HomePage() {
  const tenant = await getCurrentTenant();
  if (tenant.slug === "btp-agent-pro" || tenant.slug === "loc-inter-tp") {
    return (
      <LandingRegional
        tenantName={tenant.name}
        branding={tenant.branding}
      />
    );
  }

  const [featured, agencies] = await Promise.all([
    getFeaturedTools(),
    listAgencies(),
  ]);

  const city = tenant.branding.city ?? VENDEE_HUB_CITY;
  const region = tenant.branding.region ?? VENDEE_REGION_NAME;

  return (
    <div>
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/10 via-surface-warm to-background dark:from-primary/20 dark:via-background dark:to-background">
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-40">
          <div className="absolute right-0 top-0 size-80 rounded-full bg-primary/22 blur-3xl" />
          <div className="absolute -left-10 bottom-0 size-64 rounded-full bg-accent-orange/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_minmax(260px,360px)]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                {city} · {region}
              </p>
              <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
                Location d’outils{" "}
                <span className="text-primary">BTP & plomberie</span> — simple, rapide,
                pro.
              </h1>
              <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
                Nacelles, mini-pelles, outillage pro : recherchez, réservez en ligne,
                payez l’acompte en ligne en toute sécurité. Livraison 24h sur secteur.
              </p>
              <div className="mt-10 max-w-5xl">
                <SearchBar />
              </div>
              <div className="mt-10 flex flex-wrap gap-3 sm:gap-4">
                <Button
                  asChild
                  variant="cta"
                  className="min-h-12 px-6 text-base font-semibold sm:text-sm"
                >
                  <Link href="/catalogue">
                    Réservez un outil
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard/loueur">Espace loueur</Link>
                </Button>
              </div>
            </div>
            <DecorativeHeroCollage />
          </div>
          <DecorativePhotoStrip />
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border bg-card p-5">
              <p className="text-3xl font-bold text-primary">
                {featured.length > 0 ? `${featured.length}+` : "—"}
              </p>
              <p className="text-sm text-muted-foreground">
                modèles mis en avant — catalogue complet en ligne
              </p>
            </div>
            <div className="rounded-2xl border bg-card p-5 flex gap-3">
              <Truck className="size-8 text-primary shrink-0" />
              <div>
                <p className="font-semibold">Livraison 24h</p>
                <p className="text-sm text-muted-foreground">
                  Vendée — La Roche, Sables, Challans & alentours
                </p>
              </div>
            </div>
            <div className="rounded-2xl border bg-card p-5 flex gap-3">
              <ShieldCheck className="size-8 text-primary shrink-0" />
              <div>
                <p className="font-semibold">Paiement sécurisé</p>
                <p className="text-sm text-muted-foreground">
                  CB sécurisée — acompte 50 % + solde
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DecorativePhotoGallery
        title="En images"
        subtitle="Un aperçu du matériel et de l’ambiance chantier — catalogue détaillé en ligne."
      />

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Sélection du moment</h2>
            <p className="text-muted-foreground mt-1">
              Extraits du catalogue — filtres avancés sur la page catalogue.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/catalogue">Tout voir</Link>
          </Button>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((t, i) => (
            <ToolCard key={t.id} tool={t} index={i} />
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold">Nos agences & zone de livraison</h2>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Deux points de service en Vendée (La Roche-sur-Yon, Les Sables-d’Olonne)
            — carte Google Maps si la clé est configurée.
          </p>
          <div className="mt-8">
            <AgencyMap agencies={agencies} />
          </div>
        </div>
      </section>
    </div>
  );
}
