/**
 * Entité métier « Dépense » — alignée sur le JSON Schema (formulaires, IA, exports).
 * Persistance Supabase `ops_expenses` : `label` ← titre, `amount_ttc_cents` ← montant TTC × 100,
 * `expense_date` ← date, `category` ← categorie, `metadata` ← fournisseur, mode paiement, références, etc.
 * Les statuts métier (`statut_paiement`) peuvent être projetés sur `status` (`pending`/`paid`/…) selon les règles métier.
 */
export const DEPENSE_CATEGORIES = [
  "loyer",
  "salaires",
  "fournitures",
  "transport",
  "marketing",
  "informatique",
  "services",
  "taxes",
  "autre",
] as const;

export type DepenseCategory = (typeof DEPENSE_CATEGORIES)[number];

/** Statut de paiement (libellés métier). */
export const DEPENSE_STATUT_PAIEMENT = ["payée", "en_attente", "en_retard"] as const;
export type DepenseStatutPaiement = (typeof DEPENSE_STATUT_PAIEMENT)[number];

export const DEPENSE_MODE_PAIEMENT = ["virement", "chèque", "carte", "espèces", "autre"] as const;
export type DepenseModePaiement = (typeof DEPENSE_MODE_PAIEMENT)[number];

export const DEPENSE_ENTITY_JSON_SCHEMA = {
  name: "Depense",
  type: "object",
  properties: {
    titre: { type: "string" },
    categorie: {
      type: "string",
      enum: [...DEPENSE_CATEGORIES],
      default: "autre",
    },
    fournisseur_id: { type: "string" },
    fournisseur_nom: { type: "string" },
    montant_ht: { type: "number" },
    taux_tva: { type: "number", default: 20 },
    montant_ttc: { type: "number" },
    date: { type: "string", format: "date" },
    statut_paiement: {
      type: "string",
      enum: [...DEPENSE_STATUT_PAIEMENT],
      default: "en_attente",
    },
    mode_paiement: {
      type: "string",
      enum: [...DEPENSE_MODE_PAIEMENT],
      default: "virement",
    },
    reference: { type: "string" },
    notes: { type: "string" },
  },
  required: ["titre", "montant_ttc", "date"],
} as const;

/** Montants en euros (nombre) ; pour la base, convertir le TTC en centimes. */
export type DepenseEntity = {
  titre: string;
  categorie?: DepenseCategory;
  fournisseur_id?: string;
  fournisseur_nom?: string;
  montant_ht?: number;
  taux_tva?: number;
  montant_ttc: number;
  /** ISO date `YYYY-MM-DD` */
  date: string;
  statut_paiement?: DepenseStatutPaiement;
  mode_paiement?: DepenseModePaiement;
  reference?: string;
  notes?: string;
};

export function defaultDepenseEntity(overrides?: Partial<DepenseEntity>): DepenseEntity {
  const today = new Date().toISOString().slice(0, 10);
  return {
    titre: "",
    montant_ttc: 0,
    date: today,
    categorie: "autre",
    taux_tva: 20,
    statut_paiement: "en_attente",
    mode_paiement: "virement",
    ...overrides,
  };
}
