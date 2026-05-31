/**
 * Entité métier « Produit » (catalogue / article loué ou vendu).
 * Persistance typique : `public.tools` — à mapper selon l’écran (`title` → nom, `price_per_day_cents`
 * ↔ prix HT selon règle métier, `stock_units` / `stock_minimum`, catégories catalogue vs `categorie` schéma).
 */
export const PRODUIT_CATEGORIES = ["produit", "service", "consommable", "autre"] as const;
export type ProduitCategorie = (typeof PRODUIT_CATEGORIES)[number];

export const PRODUIT_ENTITY_JSON_SCHEMA = {
  name: "Produit",
  type: "object",
  properties: {
    nom: { type: "string" },
    description: { type: "string" },
    reference: { type: "string" },
    categorie: {
      type: "string",
      enum: [...PRODUIT_CATEGORIES],
      default: "produit",
    },
    prix_unitaire_ht: { type: "number" },
    taux_tva: { type: "number", default: 20 },
    stock_actuel: { type: "number", default: 0 },
    stock_minimum: { type: "number", default: 0 },
    unite: { type: "string", default: "unité" },
  },
  required: ["nom", "prix_unitaire_ht"],
} as const;

/** Prix HT en euros ; stocks en unités définies par `unite`. */
export type ProduitEntity = {
  nom: string;
  description?: string;
  reference?: string;
  categorie?: ProduitCategorie;
  prix_unitaire_ht: number;
  taux_tva?: number;
  stock_actuel?: number;
  stock_minimum?: number;
  unite?: string;
};

export function defaultProduitEntity(overrides?: Partial<ProduitEntity>): ProduitEntity {
  return {
    nom: "",
    prix_unitaire_ht: 0,
    categorie: "produit",
    taux_tva: 20,
    stock_actuel: 0,
    stock_minimum: 0,
    unite: "unité",
    ...overrides,
  };
}
