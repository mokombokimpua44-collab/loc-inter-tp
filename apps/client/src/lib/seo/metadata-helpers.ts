import type { Metadata } from "next";
import { PLATFORM, PUBLIC_BRAND_NAME } from "@/lib/platform";
import type { TenantBranding } from "@/lib/tenant/types";

type TenantLike = {
  slug: string;
  name: string;
  branding: TenantBranding;
};

export function buildRootMetadata(tenant: TenantLike): Metadata {
  const product = tenant.branding.productName ?? tenant.name ?? PUBLIC_BRAND_NAME;
  const city = tenant.branding.city ?? "France";
  const region = tenant.branding.region;
  const tagline =
    tenant.branding.tagline ?? PLATFORM.shortDescription;

  const isLocMarket =
    tenant.slug === "btp-agent-pro" || tenant.slug === "loc-inter-tp";

  const description = isLocMarket
    ? `${product} — location matériel BTP en Vendée et alentours. Prix, disponibilité en direct, devis rapide, livraison, réservation et paiement en ligne.`
    : `${product} — location et gestion matériel (${city}).`;

  const keywords = isLocMarket
    ? [
        "location BTP Vendée",
        "location matériel La Roche-sur-Yon",
        "nacelle location Vendée",
        "mini-pelle Les Sables",
        "loueur matériel chantier",
        "LOCINTER.TP",
        product,
      ]
    : ["location BTP", "location matériel chantier", product, city];

  return {
    title: {
      default: `${product} — location matériel professionnelle`,
      template: `%s | ${product}`,
    },
    description,
    keywords,
    openGraph: {
      title: product,
      description: tagline,
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: product,
      description: tagline,
    },
    appleWebApp: {
      capable: true,
      title: product,
      statusBarStyle: "default",
    },
    icons: {
      icon: "/images/logo.svg",
      apple: "/images/logo.svg",
    },
    ...(region && isLocMarket
      ? {
          other: {
            "geo.region": "FR-PDL",
            "geo.placename": city,
          },
        }
      : {}),
  };
}
