/**
 * Identité technique interne (dépôt, logs) — ne jamais afficher aux utilisateurs finaux.
 * L’interface publique utilise exclusivement la marque tenant (LOC INTER TP).
 */
export const INTERNAL_CODE_NAME = "BTP_AGENT_PRO_CODEBASE" as const;

/** Fallback unique pour textes utilisateur si branding tenant absent */
export const PUBLIC_BRAND_NAME = "LOC INTER TP" as const;

export const PLATFORM = {
  /** @deprecated pour l’UI — utiliser PUBLIC_BRAND_NAME ou tenant.branding */
  internalCodeName: INTERNAL_CODE_NAME,
  shortDescription:
    "Plateforme de location matériel BTP : catalogue, stock, devis, factures, SMS et e-mails.",
  supportEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contact@locintertp.com",
} as const;
