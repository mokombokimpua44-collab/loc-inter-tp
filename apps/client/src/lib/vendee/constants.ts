/** Département 85 — contexte géographique unique pour l’app LOC INTER TP. */
export const VENDEE_DEPARTMENT_NAME = "Vendée";
export const VENDEE_REGION_NAME = "Pays de la Loire";
/** Préfecture / pôle principal (rayon livraison & adresse par défaut). */
export const VENDEE_HUB_CITY = "La Roche-sur-Yon";

/** Livraison depuis l’agence hub (La Roche) : €/km (hors taxes, indicatif). */
export const VENDEE_DELIVERY_EUR_PER_KM = 0.8;

/** Abonnement artisan indicatif (affichage + Stripe). */
export const VENDEE_SUBSCRIPTION_MONTHLY_EUR = 49;

export const VENDEE_DEFAULT_CITIES = [
  "La Roche-sur-Yon",
  "Les Sables-d'Olonne",
  "Montaigu-Vendée",
] as const;
