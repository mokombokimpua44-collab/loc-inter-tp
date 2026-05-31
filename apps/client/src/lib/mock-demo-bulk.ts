/**
 * Données catalogue démo volumineuses (sans Supabase) : agences « acteurs pro »
 * et fiches matériel supplémentaires pour scroll / filtres / chatbot.
 */
import type { Agency, Tool, ToolCategory } from "@/lib/database.types";
import { PRODUCT_IMAGES } from "@/lib/media/unsplash";
import { TENANT_IDS } from "@/lib/tenant/constants";

const IMGS = [
  PRODUCT_IMAGES.nacelleArticulee,
  PRODUCT_IMAGES.miniPelle,
  PRODUCT_IMAGES.enginChantier,
  PRODUCT_IMAGES.chariotManutention,
  PRODUCT_IMAGES.compactageRoute,
  PRODUCT_IMAGES.groupeElectrogene,
  PRODUCT_IMAGES.betonniere,
  PRODUCT_IMAGES.echafaudage,
  PRODUCT_IMAGES.atelierOutils,
  PRODUCT_IMAGES.aspirateurPro,
  PRODUCT_IMAGES.plomberieCanalisation,
  PRODUCT_IMAGES.pompeEau,
  PRODUCT_IMAGES.nacelleCiseaux,
  PRODUCT_IMAGES.nacelleTelescopique,
  PRODUCT_IMAGES.soudure,
  PRODUCT_IMAGES.etabliOutils,
];

const CITIES = [
  "La Roche-sur-Yon",
  "Les Sables-d'Olonne",
  "Challans",
  "Montaigu",
  "Fontenay-le-Comte",
  "Luçon",
  "Noirmoutier-en-l'Île",
  "Aizenay",
];

const BRANDS = [
  "Loc Pro Vendée",
  "BTP Express 85",
  "Lift Ouest",
  "Matériel Plus",
  "Chantier Services",
  "Atlante TP",
  "Océane Loc",
  "Grand Pays Matériels",
  "Vendée BTP Rental",
  "Eurolevage Atlantique",
];

type Fam = {
  w: string;
  cat: ToolCategory;
  sub: string;
  spec: Record<string, string>;
};

const FAMILIES: Fam[] = [
  { w: "Nacelle articulée", cat: "btp", sub: "Nacelles", spec: { h_m: "14" } },
  { w: "Nacelle ciseaux", cat: "btp", sub: "Nacelles", spec: { h_m: "8" } },
  { w: "Mini-pelle", cat: "btp", sub: "Mini-pelles", spec: { t: "2" } },
  { w: "Chargeuse articulée", cat: "manutention", sub: "Manutention", spec: { t: "6" } },
  { w: "Camion benne TP", cat: "btp", sub: "Transport", spec: { t: "12" } },
  { w: "Compacteur tandem", cat: "compactage", sub: "Compactage", spec: { t: "6" } },
  { w: "Plaque vibrante", cat: "compactage", sub: "Compactage", spec: { kg: "140" } },
  { w: "Groupe électrogène", cat: "energie_air", sub: "Énergie", spec: { kva: "10" } },
  { w: "Échafaudage multidirectionnel", cat: "echafaudage", sub: "Échafaudages", spec: { m2: "60" } },
  { w: "Bétonnière", cat: "beton_mortier", sub: "Béton", spec: { l: "160" } },
  { w: "Scie à sol", cat: "decoupe_percage", sub: "Découpe", spec: { mm: "450" } },
  { w: "Foreuse verticale", cat: "forage", sub: "Forage", spec: { mm: "200" } },
  { w: "Aspirateur chantier", cat: "aspiration_nettoyage", sub: "Aspiration", spec: { w: "1400" } },
  { w: "Rouleau compresseur", cat: "compactage", sub: "Compactage", spec: { t: "12" } },
  { w: "Déshumidificateur pro", cat: "plomberie", sub: "Séchage", spec: { l: "50" } },
];

function agencyUuid(i: number): string {
  const hex = (300_000 + i).toString(16).padStart(12, "0");
  return `cafe0000-0000-4000-8000-${hex}`;
}

function toolUuid(i: number): string {
  const hex = (400_000 + i).toString(16).padStart(12, "0");
  return `decaf000-0000-4000-8000-${hex}`;
}

/** 50 points de contact / agences « pro » pour une démo réaliste. */
export const DEMO_PRO_AGENCIES: Agency[] = Array.from({ length: 50 }, (_, i) => {
  const city = CITIES[i % CITIES.length]!;
  const brand = BRANDS[i % BRANDS.length]!;
  return {
    id: agencyUuid(i + 1),
    tenant_id: TENANT_IDS.locInterTp,
    nom: `${brand} — équipe ${String(i + 1).padStart(2, "0")} (${city})`,
    adresse: `ZA démo ${i + 1}, ${city}, Vendée`,
    lat: 46.67 + (i % 10) * 0.015,
    lng: -1.42 - (i % 10) * 0.012,
    zone_km: 25 + (i % 18),
  };
});

const STATUSES: Array<"available" | "limited" | "unavailable"> = [
  "available",
  "available",
  "available",
  "limited",
];

/** 120 fiches supplémentaires (avec le catalogue existant → 150+ références). */
export const DEMO_BULK_TOOLS: Tool[] = Array.from({ length: 120 }, (_, i) => {
  const fam = FAMILIES[i % FAMILIES.length]!;
  const city = CITIES[i % CITIES.length]!;
  const agency = DEMO_PRO_AGENCIES[i % DEMO_PRO_AGENCIES.length]!;
  const n = i + 1;
  const slug = `demo-engin-${fam.cat}-${n}`;
  const title = `${fam.w} · ref ${n} — ${city}`;
  return {
    tenant_id: TENANT_IDS.locInterTp,
    id: toolUuid(n),
    slug,
    title,
    description: `Matériel pro (jeu démo) — ${fam.sub}. Livraison ${city} et alentours.`,
    category: fam.cat,
    subcategory: fam.sub,
    price_per_day_cents: 2800 + (i % 200) * 95,
    agence_id: agency.id,
    owner_id: null,
    images: [IMGS[i % IMGS.length]!],
    specs: fam.spec,
    stock_status: STATUSES[i % STATUSES.length]!,
    is_published: true,
    location_city: i % 9 === 0 ? "Angers" : city,
  };
});
