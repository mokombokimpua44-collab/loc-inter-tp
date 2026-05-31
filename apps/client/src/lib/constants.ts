/** @deprecated Préférer getCurrentTenant() / useTenantOptional() pour le white-label */
export const BRAND = {
  name: "LOC INTER TP",
  city: "La Roche-sur-Yon",
  region: "Pays de la Loire",
  tagline: "Location d’outils BTP & plomberie — Vendée et alentours",
};

export const VAT_RATE = 0.2;

export const DEPOSIT_RATIO = 0.5;

export function formatEUR(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export function tvaFromTtc(ttcCents: number) {
  const ttc = ttcCents / 100;
  const ht = ttc / (1 + VAT_RATE);
  const tva = ttc - ht;
  return { htCents: Math.round(ht * 100), tvaCents: Math.round(tva * 100) };
}
