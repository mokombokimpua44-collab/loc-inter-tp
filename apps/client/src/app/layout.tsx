import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import Chatbot from "@/components/Chatbot";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buildRootMetadata } from "@/lib/seo/metadata-helpers";
import { getSiteUrl } from "@/lib/site-url";
import { getCurrentTenant, tenantCssVars } from "@/lib/tenant/resolve";
import {
  VENDEE_DEFAULT_CITIES,
  VENDEE_HUB_CITY,
  VENDEE_REGION_NAME,
} from "@/lib/vendee/constants";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getCurrentTenant();
  const base = buildRootMetadata({
    slug: tenant.slug,
    name: tenant.name,
    branding: tenant.branding,
  });
  return {
    ...base,
    metadataBase: new URL(getSiteUrl()),
    title: "LOC INTER TP — Gestion Pro BTP",
    description:
      "LOC INTER TP — Gestion Pro BTP : locations, chantiers, compta",
    icons: {
      icon: "/images/logo.svg",
      apple: "/images/logo.svg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tenant = await getCurrentTenant();
  const product = tenant.branding.productName ?? tenant.name;
  const city = tenant.branding.city ?? VENDEE_HUB_CITY;
  const region = tenant.branding.region ?? VENDEE_REGION_NAME;
  const siteUrl = getSiteUrl();

  const areaServed =
    tenant.slug === "btp-agent-pro" || tenant.slug === "loc-inter-tp"
      ? [
          { "@type": "AdministrativeArea", name: "Vendée" },
          ...VENDEE_DEFAULT_CITIES.map((name) => ({ "@type": "City", name })),
        ]
      : region;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: product,
        description:
          tenant.branding.tagline ?? `${product} — location BTP`,
        publisher: { "@id": `${siteUrl}/#business` },
      },
      {
        "@type": "LocalBusiness",
        "@id": `${siteUrl}/#business`,
        name: product,
        url: siteUrl,
        address: {
          "@type": "PostalAddress",
          addressLocality: city,
          addressRegion: region,
          addressCountry: "FR",
        },
        areaServed,
      },
    ],
  };

  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
      style={tenantCssVars(tenant.branding)}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col font-sans"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers tenant={tenant}>
          <SiteHeader />
          <main className="terrain-main flex-1 pb-[calc(72px+env(safe-area-inset-bottom,0px))] md:pb-0">
            {children}
          </main>
          <SiteFooter />
          {tenant.slug === "btp-agent-pro" || tenant.slug === "loc-inter-tp" ? null : (
            <Chatbot />
          )}
        </Providers>
      </body>
    </html>
  );
}
