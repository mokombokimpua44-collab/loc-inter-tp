/**
 * Entité métier « Location » (réservation matériel) — JSON Schema métier.
 * Persistance typique : `public.reservations` + `tools` (`tool_id`, dates, `status`, montants),
 * références client / chantier souvent dérivées ou dans des métadonnées selon l’écran.
 * Les statuts DB (`pending`, `deposit_paid`, `paid`, …) se projettent sur les libellés métier
 * via filtres / agrégations (voir console Locations), pas une correspondance 1:1 stricte.
 */
export const LOCATION_STATUT_METIER = [
  "en_cours",
  "terminée",
  "payée",
  "en_retard",
  "annulée",
] as const;
export type LocationStatutMetier = (typeof LOCATION_STATUT_METIER)[number];

/** Modes de paiement pour une location (sans valeur « autre », contrairement aux dépenses). */
export const LOCATION_MODE_PAIEMENT = ["virement", "chèque", "carte", "espèces"] as const;
export type LocationModePaiement = (typeof LOCATION_MODE_PAIEMENT)[number];

export const LOCATION_ENTITY_JSON_SCHEMA = {
  name: "Location",
  type: "object",
  properties: {
    numero: {
      type: "string",
      description: "Numéro de location (ex: LOC-2026-001)",
    },
    client_nom: {
      type: "string",
      description: "Nom du client / chantier",
    },
    client_id: { type: "string" },
    materiel: {
      type: "string",
      description: "Nom du matériel loué (nacelle, engin, etc.)",
    },
    produit_id: { type: "string" },
    quantite: { type: "number", default: 1 },
    date_debut: { type: "string", format: "date" },
    date_fin: { type: "string", format: "date" },
    nb_jours: { type: "number", default: 1 },
    prix_jour_ht: { type: "number" },
    cout_achat_jour: {
      type: "number",
      description: "Coût d'achat/revient par jour (pour calcul marge)",
    },
    total_ht: { type: "number" },
    total_ttc: { type: "number" },
    marge_ht: {
      type: "number",
      description: "Marge calculée automatiquement",
    },
    taux_marge: {
      type: "number",
      description: "Taux de marge en %",
    },
    statut: {
      type: "string",
      enum: [...LOCATION_STATUT_METIER],
      default: "en_cours",
    },
    mode_paiement: {
      type: "string",
      enum: [...LOCATION_MODE_PAIEMENT],
      default: "virement",
    },
    chantier: {
      type: "string",
      description: "Nom ou adresse du chantier",
    },
    notes: { type: "string" },
  },
  required: ["client_nom", "materiel", "date_debut", "prix_jour_ht"],
} as const;

/** Montants en euros (nombres). Les montants persistés en centimes se convertissent ×100 / ÷100. */
export type LocationEntity = {
  numero?: string;
  client_nom: string;
  client_id?: string;
  materiel: string;
  produit_id?: string;
  quantite?: number;
  /** ISO `YYYY-MM-DD` */
  date_debut: string;
  date_fin?: string;
  nb_jours?: number;
  prix_jour_ht: number;
  cout_achat_jour?: number;
  total_ht?: number;
  total_ttc?: number;
  marge_ht?: number;
  /** Pourcentage */
  taux_marge?: number;
  statut?: LocationStatutMetier;
  mode_paiement?: LocationModePaiement;
  chantier?: string;
  notes?: string;
};

export function defaultLocationEntity(overrides?: Partial<LocationEntity>): LocationEntity {
  const today = new Date().toISOString().slice(0, 10);
  return {
    client_nom: "",
    materiel: "",
    date_debut: today,
    prix_jour_ht: 0,
    quantite: 1,
    nb_jours: 1,
    statut: "en_cours",
    mode_paiement: "virement",
    ...overrides,
  };
}
