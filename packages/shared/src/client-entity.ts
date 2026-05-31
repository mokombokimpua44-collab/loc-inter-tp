/**
 * Entité CRM « Client » (fiche contact / entreprise) — alignée sur le JSON Schema métier.
 * Données Supabase `business_clients` : mapper `nom` → `name` + `company_name`, champs
 * d’adresse / SIRET / type dans `notes` (jsonb) ou colonnes dédiées si une migration les ajoute.
 */
export const CLIENT_ENTITY_JSON_SCHEMA = {
  name: "Client",
  type: "object",
  properties: {
    nom: {
      type: "string",
      description: "Nom complet ou raison sociale",
    },
    email: {
      type: "string",
      format: "email",
    },
    telephone: {
      type: "string",
    },
    adresse: {
      type: "string",
    },
    ville: {
      type: "string",
    },
    code_postal: {
      type: "string",
    },
    pays: {
      type: "string",
      default: "France",
    },
    siret: {
      type: "string",
    },
    tva_intra: {
      type: "string",
    },
    type: {
      type: "string",
      enum: ["client", "fournisseur", "les deux"],
      default: "client",
    },
    notes: {
      type: "string",
    },
  },
  required: ["nom"],
} as const;

export type ClientEntityType = "client" | "fournisseur" | "les deux";

/** Valeurs du schéma (toutes propriétés optionnelles sauf `nom`). */
export type ClientEntity = {
  nom: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  ville?: string;
  code_postal?: string;
  /** Défaut métier : France */
  pays?: string;
  siret?: string;
  tva_intra?: string;
  /** client | fournisseur | les deux */
  type?: ClientEntityType;
  notes?: string;
};

export function defaultClientEntity(overrides?: Partial<ClientEntity>): ClientEntity {
  return {
    nom: "",
    pays: "France",
    type: "client",
    ...overrides,
  };
}
