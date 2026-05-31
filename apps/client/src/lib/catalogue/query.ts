import type { ToolCategory } from "@/lib/database.types";

/** Catégories valides côté UI (alignées sur les filtres exposés au public). */
export const PUBLIC_TOOL_CATEGORIES = ["btp", "plomberie"] as const;
export type PublicToolCategory = (typeof PUBLIC_TOOL_CATEGORIES)[number];

export function isPublicToolCategory(
  value: string | null | undefined
): value is PublicToolCategory {
  return value === "btp" || value === "plomberie";
}

/**
 * Parse une valeur brute de paramètre `category` (URL, formulaire) vers
 * une `ToolCategory` publique. Retourne `undefined` si la valeur est
 * vide, manquante ou hors enum public — pour éviter d'envoyer une
 * catégorie illégale à `/api/catalogue` ou à `listTools`.
 */
export function parseCatalogueCategoryParam(
  value: string | null | undefined
): PublicToolCategory | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return isPublicToolCategory(trimmed) ? trimmed : undefined;
}

export type CatalogueFilters = {
  q?: string;
  ville?: string;
  category?: ToolCategory;
  start?: string;
  end?: string;
};

export type CatalogueApiQueryInput = CatalogueFilters & {
  offset: number;
  limit: number;
};

/**
 * Construit la query-string envoyée à `/api/catalogue`.
 * Source de vérité partagée entre le catalogue public et le chatbot.
 */
export function buildCatalogueApiQuery(parts: CatalogueApiQueryInput): string {
  const p = new URLSearchParams();
  p.set("offset", String(parts.offset));
  p.set("limit", String(parts.limit));
  if (parts.q?.trim()) p.set("q", parts.q.trim());
  if (parts.category) p.set("category", parts.category);
  if (parts.ville?.trim()) p.set("ville", parts.ville.trim());
  if (parts.start) p.set("start", parts.start);
  if (parts.end) p.set("end", parts.end);
  return p.toString();
}

/**
 * Construit le pathname `/catalogue?…` à afficher dans le navigateur,
 * en conservant `category` uniquement quand elle n'est pas `all`.
 */
export function buildCatalogueBrowserPath(parts: {
  q?: string;
  category?: ToolCategory | "all";
  ville?: string;
  start?: string;
  end?: string;
}): string {
  const p = new URLSearchParams();
  if (parts.q?.trim()) p.set("q", parts.q.trim());
  if (parts.category && parts.category !== "all") p.set("category", parts.category);
  if (parts.ville?.trim()) p.set("ville", parts.ville.trim());
  if (parts.start) p.set("start", parts.start);
  if (parts.end) p.set("end", parts.end);
  const qs = p.toString();
  return qs ? `/catalogue?${qs}` : "/catalogue";
}

/**
 * Extrait les filtres catalogue depuis un `URLSearchParams` (ex : `useSearchParams()`).
 * Les valeurs non parsables (catégorie hors enum) sont ignorées.
 */
export function readCatalogueFiltersFromSearchParams(
  params: URLSearchParams | { get(name: string): string | null }
): CatalogueFilters {
  const get = (k: string) => params.get(k)?.trim() || undefined;
  const rawCategory = get("category");
  const category = isPublicToolCategory(rawCategory) ? rawCategory : undefined;
  return {
    q: get("q"),
    ville: get("ville"),
    category,
    start: get("start"),
    end: get("end"),
  };
}

/** True si au moins un filtre catalogue est présent. */
export function hasAnyCatalogueFilter(filters: CatalogueFilters): boolean {
  return Boolean(
    filters.q?.trim() ||
      filters.ville?.trim() ||
      filters.category ||
      filters.start ||
      filters.end
  );
}
