/**
 * Entité métier « Facture » (facture / devis / avoir) — JSON Schema métier.
 * Persistance Supabase `ops_invoices` : `reference` ← numero, `status` en anglais (voir map ci‑dessous),
 * `metadata.doc_type` ← type, `metadata.client_nom`, `metadata.lignes`, totaux, notes, conditions,
 * `due_date` ← date_echeance, date d’émission souvent `created_at` ou `metadata.date_emission`.
 */
export const FACTURE_DOC_TYPES = ["facture", "devis", "avoir"] as const;
export type FactureDocType = (typeof FACTURE_DOC_TYPES)[number];

/** Statuts affichage métier (schéma JSON). */
export const FACTURE_STATUT_METIER = [
  "brouillon",
  "envoyée",
  "payée",
  "en_retard",
  "annulée",
] as const;
export type FactureStatutMetier = (typeof FACTURE_STATUT_METIER)[number];

/** Valeurs `ops_invoices.status` (base). */
export type FactureStatutDb = "draft" | "sent" | "paid" | "overdue" | "cancelled";

export const FACTURE_STATUT_METIER_TO_DB: Record<FactureStatutMetier, FactureStatutDb> = {
  brouillon: "draft",
  envoyée: "sent",
  payée: "paid",
  en_retard: "overdue",
  annulée: "cancelled",
};

export const FACTURE_STATUT_DB_TO_METIER: Record<FactureStatutDb, FactureStatutMetier> = {
  draft: "brouillon",
  sent: "envoyée",
  paid: "payée",
  overdue: "en_retard",
  cancelled: "annulée",
};

const FACTURE_LIGNE_PROPERTIES = {
  produit_id: { type: "string" },
  description: { type: "string" },
  quantite: { type: "number" },
  prix_unitaire_ht: { type: "number" },
  taux_tva: { type: "number" },
  total_ht: { type: "number" },
} as const;

export const FACTURE_ENTITY_JSON_SCHEMA = {
  name: "Facture",
  type: "object",
  properties: {
    numero: { type: "string" },
    type: {
      type: "string",
      enum: [...FACTURE_DOC_TYPES],
      default: "facture",
    },
    statut: {
      type: "string",
      enum: [...FACTURE_STATUT_METIER],
      default: "brouillon",
    },
    client_id: { type: "string" },
    client_nom: { type: "string" },
    date_emission: { type: "string", format: "date" },
    date_echeance: { type: "string", format: "date" },
    lignes: {
      type: "array",
      items: {
        type: "object",
        properties: FACTURE_LIGNE_PROPERTIES,
      },
    },
    total_ht: { type: "number" },
    total_tva: { type: "number" },
    total_ttc: { type: "number" },
    notes: { type: "string" },
    conditions: { type: "string" },
  },
  required: ["type", "client_nom", "date_emission"],
} as const;

export type FactureLigneEntity = {
  produit_id?: string;
  description?: string;
  quantite?: number;
  prix_unitaire_ht?: number;
  taux_tva?: number;
  total_ht?: number;
};

/** Montants en euros (nombres). En base, `amount_ttc_cents` = total TTC × 100. */
export type FactureEntity = {
  numero?: string;
  type: FactureDocType;
  statut?: FactureStatutMetier;
  client_id?: string;
  client_nom: string;
  /** ISO `YYYY-MM-DD` */
  date_emission: string;
  date_echeance?: string;
  lignes?: FactureLigneEntity[];
  total_ht?: number;
  total_tva?: number;
  total_ttc?: number;
  notes?: string;
  conditions?: string;
};

export function defaultFactureEntity(overrides?: Partial<FactureEntity>): FactureEntity {
  const today = new Date().toISOString().slice(0, 10);
  return {
    type: "facture",
    statut: "brouillon",
    client_nom: "",
    date_emission: today,
    lignes: [],
    ...overrides,
  };
}
