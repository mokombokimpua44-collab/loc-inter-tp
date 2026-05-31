import type { CSSProperties } from "react";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { TENANT_IDS } from "@/lib/tenant/constants";
import type { TenantBranding, TenantRow } from "@/lib/tenant/types";
import { VENDEE_HUB_CITY, VENDEE_REGION_NAME } from "@/lib/vendee/constants";

export { TENANT_IDS };

const DEMO_LOC_BRANDING: TenantBranding = {
  productName: PUBLIC_BRAND_NAME,
  tagline:
    "Location matériel BTP en Vendée — disponibilité, tarifs clairs, livraison",
  primary: "#1B4F8A",
  foreground: "#1A1A1A",
  city: VENDEE_HUB_CITY,
  region: VENDEE_REGION_NAME,
  logoUrl: "/images/logo.svg",
};

/** Tenant technique historique — l’affichage public utilise toujours LOC INTER TP */
const DEMO_GENERIC_BRANDING: TenantBranding = {
  productName: PUBLIC_BRAND_NAME,
  tagline:
    "Location BTP Vendée et alentours — dispo claire, devis rapide, livraison",
  primary: "#1B4F8A",
  foreground: "#1A1A1A",
  city: VENDEE_HUB_CITY,
  region: VENDEE_REGION_NAME,
  logoUrl: "/images/logo.svg",
};

function getTenantSlugFromEnv(): string {
  return (
    process.env.NEXT_PUBLIC_TENANT_SLUG ??
    process.env.NEXT_PUBLIC_DEFAULT_TENANT_SLUG ??
    "loc-inter-tp"
  );
}

function getTenantIdFromEnv(): string | null {
  const id = process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID;
  return id && id.length > 0 ? id : null;
}

export function getDefaultTenantIdSync(): string {
  const slug = getTenantSlugFromEnv();
  if (slug === "btp-agent-pro") return TENANT_IDS.btpAgentPro;
  return TENANT_IDS.locInterTp;
}

export async function getCurrentTenant(): Promise<{
  id: string;
  slug: string;
  name: string;
  branding: TenantBranding;
}> {
  const slug = getTenantSlugFromEnv();
  const envId = getTenantIdFromEnv();
  const { supabaseUrl } = getPublicEnv();

  if (!supabaseUrl) {
    if (slug === "loc-inter-tp") {
      return {
        id: TENANT_IDS.locInterTp,
        slug: "loc-inter-tp",
        name: PUBLIC_BRAND_NAME,
        branding: DEMO_LOC_BRANDING,
      };
    }
    return {
      id: TENANT_IDS.btpAgentPro,
      slug: "btp-agent-pro",
      name: PUBLIC_BRAND_NAME,
      branding: DEMO_GENERIC_BRANDING,
    };
  }

  // IMPORTANT: ce module est consommé par des composants Pages Router.
  // On évite `next/headers` ici en utilisant un client Supabase "public" sans cookies.
  const { supabaseAnonKey } = getPublicEnv();
  const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let q = supabase.from("tenants").select("*");
  if (envId) {
    q = q.eq("id", envId);
  } else {
    q = q.eq("slug", slug);
  }
  const { data } = await q.maybeSingle();

  const row = data as TenantRow | null;
  if (row) {
    const branding = { ...(row.branding ?? {}) };
    if (!branding.productName) {
      branding.productName = PUBLIC_BRAND_NAME;
    }
    return {
      id: row.id,
      slug: row.slug,
      name: row.name === "BTP Agent Pro" ? PUBLIC_BRAND_NAME : row.name,
      branding,
    };
  }

  return {
    id: getDefaultTenantIdSync(),
    slug,
    name: PUBLIC_BRAND_NAME,
    branding: slug === "btp-agent-pro" ? DEMO_GENERIC_BRANDING : DEMO_LOC_BRANDING,
  };
}

export function tenantCssVars(branding: TenantBranding): CSSProperties {
  const primary = branding.primary ?? "#1B4F8A";
  const foreground = branding.foreground ?? "#1A1A1A";
  return {
    "--tenant-primary": primary,
    "--tenant-foreground": foreground,
    "--primary": primary,
    "--primary-foreground": "#ffffff",
    "--ring": primary,
  } as CSSProperties;
}
