import type { MetadataRoute } from "next";
import { getCurrentTenant } from "@/lib/tenant/resolve";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const tenant = await getCurrentTenant();
  const name = tenant.branding.productName ?? tenant.name;
  const primary = tenant.branding.primary ?? "#1B4F8A";

  return {
    id: "/",
    name,
    short_name: name.slice(0, 12),
    description:
      tenant.branding.tagline ??
      "LOC INTER TP — Gestion Pro BTP : locations, chantiers, compta",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F5F4F1",
    theme_color: primary,
    lang: "fr",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/images/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
