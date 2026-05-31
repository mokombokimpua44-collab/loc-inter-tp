import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Calendar,
  CreditCard,
  MousePointerClick,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  DecorativePhotoGallery,
  DecorativePhotoStrip,
} from "@/components/decorative-photos";
import { LocintertpRemotionHero } from "@/components/remotion/locintertp-remotion-hero";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { publicBrandName } from "@/lib/branding/public-brand";
import { VENDEE_DEFAULT_CITIES } from "@/lib/vendee/constants";
import type { TenantBranding } from "@/lib/tenant/types";

type Props = {
  tenantName: string;
  branding: TenantBranding;
};

const steps = [
  {
    step: "01",
    title: "Catalogue & filtres",
    text: "Recherche, catégorie, tri et budget — parc complet d’engins et produits BTP.",
    icon: Search,
  },
  {
    step: "02",
    title: "Fiche & disponibilité",
    text: "Détails, options, créneaux : vous validez la machine et la durée.",
    icon: Calendar,
  },
  {
    step: "03",
    title: "Panier & paiement",
    text: "Acompte sécurisé, confirmation et suivi — le flux pro, sans friction.",
    icon: CreditCard,
  },
];

export function LandingRegional({ tenantName, branding }: Props) {
  const brand = publicBrandName(branding, tenantName);
  const areaLine =
    branding.city && branding.region
      ? `${branding.city} · ${branding.region}`
      : `Vendée · ${VENDEE_DEFAULT_CITIES.join(" · ")}`;

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="relative min-h-[clamp(30rem,65vh,42rem)] overflow-hidden">
          {/* Hero Remotion : mise en page / overlays autorisés ici ; pas de changement dans les compositions. */}
          <LocintertpRemotionHero variant="ambient" />
          <div
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-primary/15 via-background/70 to-background motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-out"
            aria-hidden
          />
          <div className="relative z-10 mx-auto flex max-w-6xl items-center px-4 py-16 sm:py-24">
            <ScrollReveal>
              <div className="max-w-3xl">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                  {areaLine}
                </p>
                <h1 className="font-heading mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                  <span className="bg-gradient-to-r from-primary via-sky-300 to-primary bg-clip-text text-transparent">
                    {brand}
                  </span>{" "}
                  — plateforme premium de location d’engins & matériel BTP
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                  Catalogue vivant, réservation multi-étapes, panier dynamique et assistant IA
                  intégré. Une expérience fluide et technique pour les pros du terrain — sans
                  sacrifier le spectacle.
                </p>
                <div className="mt-8 premium-glass premium-card-hover rounded-2xl px-4 py-4">
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <MousePointerClick className="size-5 shrink-0 text-primary" aria-hidden />
                    <span className="font-semibold text-foreground">Parcours en 3 temps</span>
                    <span className="text-muted-foreground">
                      catalogue → fiche → réservation & paiement
                    </span>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3 sm:gap-4">
                  <Button
                    asChild
                    variant="cta"
                    className="min-h-12 px-6 text-base font-semibold shadow-lg shadow-accent-orange/25 transition hover:shadow-xl hover:shadow-accent-orange/30 sm:text-sm"
                  >
                    <Link href="/catalogue">
                      Explorer le catalogue
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="min-h-12 border-white/20 bg-white/5 hover:bg-white/10"
                  >
                    <Link href="/?chat=1">
                      <Bot className="size-4 shrink-0" aria-hidden />
                      Assistant IA
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="min-h-12 border-white/20 bg-white/5 hover:bg-white/10"
                  >
                    <Link
                      href="/dashboard/client"
                      className="inline-flex items-center gap-2"
                    >
                      <ShoppingBag className="size-4 shrink-0" aria-hidden />
                      Panier & réservations
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="lg" className="min-h-12">
                    <Link href="/login?next=/dashboard/pro">Espace professionnel</Link>
                  </Button>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  Logiciel artisans & facturation :{" "}
                  <Link href="/subscribe" className="text-primary underline underline-offset-4">
                    tarifs
                  </Link>
                  .
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-16 sm:pb-20">
          <DecorativePhotoStrip />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <ScrollReveal
              delay={0}
              className="premium-glass premium-card-hover flex gap-3 rounded-2xl p-5"
            >
              <Bot className="size-8 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Chatbot IA</p>
                <p className="text-sm text-muted-foreground">
                  Conseil, alternatives et préparation de demande — ton pro, réponses claires.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal
              delay={0.06}
              className="premium-glass premium-card-hover flex gap-3 rounded-2xl p-5"
            >
              <Package className="size-8 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Catalogue engins & produits</p>
                <p className="text-sm text-muted-foreground">
                  Filtres, tri et visuels — du terrassement à la finition.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal
              delay={0.12}
              className="premium-glass premium-card-hover flex gap-3 rounded-2xl p-5"
            >
              <Truck className="size-8 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Livraison & zone</p>
                <p className="text-sm text-muted-foreground">
                  Vendée et périphérie — créneaux coordonnés avec le chantier.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal
              delay={0.18}
              className="premium-glass premium-card-hover flex gap-3 rounded-2xl p-5"
            >
              <Sparkles className="size-8 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Tarifs transparents</p>
                <p className="text-sm text-muted-foreground">
                  Indicatifs clairs — devis ferme et options sur demande.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-background/50 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <ScrollReveal className="text-center">
            <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Réservation multi-étapes
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
              Un flux pensé pour le BTP : peu d’étapes visibles, beaucoup de clarté — animations
              fluides et retour visuel à chaque étape.
            </p>
          </ScrollReveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <ScrollReveal key={s.step} delay={i * 0.08}>
                <div className="premium-glass premium-card-hover relative h-full rounded-2xl p-6 pt-8">
                  <span className="absolute right-5 top-5 text-4xl font-extrabold tabular-nums text-primary/25">
                    {s.step}
                  </span>
                  <s.icon className="size-10 text-primary" aria-hidden />
                  <h3 className="font-heading mt-4 text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {s.text}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button asChild variant="cta" size="lg">
              <Link href="/catalogue">Commencer une réservation</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/20 bg-white/5 hover:bg-white/10"
            >
              <Link href="/contact">Demander un devis</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <ScrollReveal className="premium-glass mx-auto max-w-3xl rounded-3xl px-6 py-10 text-center">
            <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
              Assistant commercial IA
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              Matériel, ville ou code postal, dates : l’assistant structure votre demande et
              prépare la suite avec un conseiller si besoin.
            </p>
            <div className="mt-8 flex justify-center">
              <Button asChild variant="cta" size="lg" className="shadow-lg shadow-primary/20">
                <Link href="/?chat=1">
                  Ouvrir le chatbot
                </Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <DecorativePhotoGallery
        title="Matériel & ambiance pro"
        subtitle="Aperçu des équipements — nacelles, engins, outillage. Parallaxe et transitions sur le catalogue."
      />
    </div>
  );
}
