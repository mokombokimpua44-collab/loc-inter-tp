import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hostname as nodeHostname, networkInterfaces } from "node:os";
import withPWAInit from "@ducanh2912/next-pwa";

/** IPv4 locales (Wi‑Fi / Ethernet) pour `allowedDevOrigins` en dev — désactiver avec `NEXT_DEV_SKIP_AUTO_LAN=1`. */
function devLanIpv4Addresses(): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  if (process.env.NEXT_DEV_SKIP_AUTO_LAN === "1") return [];
  const nets = networkInterfaces();
  const out: string[] = [];
  for (const infos of Object.values(nets)) {
    if (!infos) continue;
    for (const info of infos) {
      if (info.internal) continue;
      const fam = String(info.family);
      const isV4 = fam === "IPv4" || fam === "4";
      if (!isV4 || !info.address || info.address.includes(":")) continue;
      out.push(info.address);
    }
  }
  return [...new Set(out)];
}

/** IPv6 non internes (sans zone %…) pour accès type `http://[fe80::…]:3000`. */
function devLanIpv6Addresses(): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  if (process.env.NEXT_DEV_SKIP_AUTO_LAN === "1") return [];
  const nets = networkInterfaces();
  const out: string[] = [];
  for (const infos of Object.values(nets)) {
    if (!infos) continue;
    for (const info of infos) {
      if (info.internal) continue;
      const fam = String(info.family);
      const isV6 = fam === "IPv6" || fam === "6";
      if (!isV6 || !info.address) continue;
      const base = info.address.split("%")[0] ?? "";
      if (base.includes(":")) out.push(base);
    }
  }
  return [...new Set(out)];
}

const extraDevOrigins = (process.env.NEXT_DEV_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const autoLanV4 = devLanIpv4Addresses();
const autoLanV6 = devLanIpv6Addresses();
const machineHost = nodeHostname().toLowerCase();

/** Hostnames only (no CIDR): Next merges this with isCsrfOriginAllowed (exact + *. DNS wildcards). */
const allowedDevOrigins = [
  ...new Set([
    "localhost",
    "127.0.0.1",
    "::1",
    "10.5.0.2",
    "*.local",
    machineHost,
    ...extraDevOrigins,
    ...autoLanV4,
    ...autoLanV6,
  ]),
];

if (process.env.NODE_ENV === "development") {
  // #region agent log
  try {
    const configDir = path.dirname(fileURLToPath(import.meta.url));
    const logFile = path.join(configDir, "..", "..", ".cursor", "debug-9b85ea.log");
    fs.appendFileSync(
      logFile,
      `${JSON.stringify({
        sessionId: "9b85ea",
        hypothesisId: "H5",
        message: "allowedDevOrigins built",
        data: {
          total: allowedDevOrigins.length,
          v4LanCount: autoLanV4.length,
          v6LanCount: autoLanV6.length,
          extraEnvCount: extraDevOrigins.length,
          machineHostLen: machineHost.length,
        },
        timestamp: Date.now(),
      })}\n`,
      "utf8"
    );
  } catch {
    /* ignore */
  }
  // #endregion
}

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  fallbacks: {
    document: "/_offline",
  },
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
  },
});

const nextConfig: NextConfig = {
  /**
   * Build à la racine du dépôt : D:\\LOC-INTER-TP\\.next (hors apps/client).
   * Évite le bug Windows où un distDir absolu type D:/.next est préfixé par le cwd.
   */
  distDir: process.env.NEXT_DIST_DIR ?? "../../.next",
  /**
   * Next 16 bloque par défaut le HMR cross-origin (sécurité).
   * Noms d'hôte uniquement (pas de CIDR) : aligné sur isCsrfOriginAllowed.
   * En dev : IPv4/IPv6 des interfaces non internes, `::1`, hostname machine (désactiver
   * l’auto avec `NEXT_DEV_SKIP_AUTO_LAN=1`). Compléter avec `NEXT_DEV_ALLOWED_ORIGINS`
   * (virgules). Aucun effet en production.
   */
  allowedDevOrigins,
  transpilePackages: [
    "@locintertp/shared",
    "@locintertp/db",
    "@locintertp/ai",
    "@locintertp/config",
    "@locintertp/auth",
    "@locintertp/ui",
  ],
  async redirects() {
    return [
      {
        source: "/manifest.json",
        destination: "/manifest.webmanifest",
        permanent: false,
      },
      {
        source: "/dashboard/chat",
        destination: "/dashboard/pro?tab=chat",
        permanent: false,
      },
      {
        source: "/dashboard/stock",
        destination: "/dashboard/pro?tab=stock",
        permanent: false,
      },
      {
        source: "/dashboard/calendar",
        destination: "/dashboard/pro?tab=calendar",
        permanent: false,
      },
      {
        source: "/dashboard/factures",
        destination: "/dashboard/pro?tab=factures",
        permanent: false,
      },
    ];
  },
  images: {
    /**
     * Escape hatch : si `NEXT_IMAGES_UNOPTIMIZED=1`, on bypasse l'Image Optimizer.
     * Utile derrière un proxy TLS d'entreprise (Zscaler) où `--use-system-ca`
     * ne suffirait pas. En conditions normales (dev ou prod), le wrapper
     * `scripts/dev-with-system-ca.mjs` règle le souci à la racine.
     */
    unoptimized: process.env.NEXT_IMAGES_UNOPTIMIZED === "1",
    qualities: [75, 80, 85, 88, 90, 92],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
    ],
  },
};

export default withPWA(nextConfig);
