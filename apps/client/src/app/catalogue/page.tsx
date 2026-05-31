import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { publicBrandName } from "@/lib/branding/public-brand";
import { listTools } from "@/lib/data/tools";
import { MOCK_TOOLS } from "@/lib/mock-data";
import { getCurrentTenant, getDefaultTenantIdSync } from "@/lib/tenant/resolve";
import { parseCatalogueCategoryParam } from "@/lib/catalogue/query";
import { CatalogueClient } from "./catalogue-client";
import { CatalogueHeroMotion } from "./catalogue-hero-motion";

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tenant = await getCurrentTenant();
  const brand = publicBrandName(tenant.branding, tenant.name);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const ville = typeof sp.ville === "string" ? sp.ville : undefined;
  const start = typeof sp.start === "string" ? sp.start : undefined;
  const end = typeof sp.end === "string" ? sp.end : undefined;
  const category = parseCatalogueCategoryParam(
    typeof sp.category === "string" ? sp.category : undefined
  );

  const initial = await listTools({ q, ville, category, limit: 12, offset: 0 });
  const tenantId = getDefaultTenantIdSync();
  const catalogDemoCount = MOCK_TOOLS.filter(
    (t) => !t.tenant_id || t.tenant_id === tenant.id
  ).length;

  return (
    <div>
      <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-primary/15 via-background to-background">
        <div
          className="catalogue-hero-aurora pointer-events-none absolute inset-0"
          aria-hidden
        />
        <CatalogueHeroMotion>
          <div className="mx-auto max-w-6xl px-4 py-10 sm:py-12">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
              {brand}
            </p>
            <h1 className="font-heading mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Catalogue matériel
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground/90">
                {catalogDemoCount}+ références matériel (jeu démo)
              </span>{" "}
              — parc structuré par familles, tarifs jour affichés, filtres et scroll infini.
              Chaque fiche mène au détail, à la disponibilité et au flux réservation / panier.
            </p>
          </div>
        </CatalogueHeroMotion>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <Suspense fallback={<Skeleton className="h-40 w-full mt-8" />}>
          <CatalogueClient
            key={`${q ?? ""}-${category ?? ""}-${ville ?? ""}-${start ?? ""}-${end ?? ""}`}
            initial={initial}
            q={q}
            ville={ville}
            start={start}
            end={end}
            category={category}
            tenantId={tenantId}
          />
        </Suspense>
      </div>
    </div>
  );
}
