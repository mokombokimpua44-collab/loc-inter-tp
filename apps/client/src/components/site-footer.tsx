"use client";

import Link from "next/link";
import { Phone } from "lucide-react";
import { useTenantOptional } from "@/components/tenant-provider";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { publicBrandName } from "@/lib/branding/public-brand";
import { VENDEE_HUB_CITY } from "@/lib/vendee/constants";
import { Logo } from "@/components/ui/Logo";
import {
  VENDEE_PHONE_DISPLAY,
  VENDEE_PHONE_TEL,
} from "@/lib/vendee/contact-info";

export function SiteFooter() {
  const tenant = useTenantOptional();
  const name = tenant
    ? publicBrandName(tenant.branding, tenant.name)
    : PUBLIC_BRAND_NAME;
  const city = tenant?.branding.city ?? VENDEE_HUB_CITY;
  const tagline =
    tenant?.branding.tagline ?? "Location et gestion BTP / plomberie";
  return (
    <footer className="border-t border-white/10 bg-muted/30 pb-[calc(72px+env(safe-area-inset-bottom,0px))] backdrop-blur-sm dark:bg-white/[0.03] md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <Logo
              width={64}
              height={64}
              className="size-16 object-contain opacity-95"
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {city} — {tagline}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Solution de location sécurisée — interface 100 % en français
          </p>
        </div>
        <div className="text-sm">
          <p className="font-medium">Liens utiles</p>
          <ul className="mt-2 space-y-1.5 text-muted-foreground">
            <li>
              <Link href="/catalogue" className="hover:text-foreground">
                Catalogue
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-foreground">
                Connexion
              </Link>
            </li>
            <li>
              <Link href="/subscribe" className="hover:text-foreground">
                Offre artisans
              </Link>
            </li>
            <li>
              <Link href="/dashboard/loueur" className="hover:text-foreground">
                Espace loueur
              </Link>
            </li>
            <li>
              <Link href="/dashboard/compta" className="hover:text-foreground">
                Comptabilité
              </Link>
            </li>
            <li>
              <Link href="/dashboard/devis" className="hover:text-foreground">
                Devis
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm sm:col-span-2 lg:col-span-1">
          <p className="font-medium">Informations légales</p>
          <p className="mt-2 text-muted-foreground leading-relaxed">
            Mentions légales, politique de confidentialité et conditions générales
            de vente : à adapter à votre structure avant ouverture au public.
          </p>
        </div>
      </div>
      <div className="border-t border-primary/10 bg-gradient-to-r from-primary/5 via-muted/40 to-primary/5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:items-start sm:gap-8">
          <div className="max-w-xl text-center sm:text-left">
            <p className="text-sm font-semibold text-foreground">
              Réactivité pensée pour le terrain
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Parc catalogue dense (démo), réservation guidée depuis chaque fiche et prise de
              contact directe — objectif produit : un parcours plus rapide que les plateformes
              généralistes de location TP.
            </p>
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:justify-start">
              <Link href="/catalogue" className="font-medium text-primary hover:underline">
                Catalogue
              </Link>
              <span aria-hidden className="text-border">
                ·
              </span>
              <Link href="/contact" className="font-medium text-primary hover:underline">
                Écrire au loueur / agence
              </Link>
            </p>
          </div>
          <a
            href={VENDEE_PHONE_TEL}
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-primary/20 bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-sm ring-1 ring-foreground/5 transition hover:border-primary/40 hover:bg-primary/5"
          >
            <span className="grid size-9 place-items-center rounded-full bg-primary/15 text-primary">
              <Phone className="size-4" aria-hidden />
            </span>
            <span className="tabular-nums tracking-tight">{VENDEE_PHONE_DISPLAY}</span>
          </a>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {name}
      </div>
    </footer>
  );
}
