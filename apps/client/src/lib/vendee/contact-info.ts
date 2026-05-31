/** Coordonnées affichées (à adapter en production). */
export const VENDEE_PHONE_DISPLAY = "02 51 00 00 00";
/** Numéro indicatif Vendée (02) — format international pour les liens `tel:`. */
export const VENDEE_PHONE_TEL = "tel:+33251000000";

/** Email affiché (NEXT_PUBLIC_CONTACT_EMAIL ou valeur par défaut). */
export function getContactEmailDisplay(): string {
  return (
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contact@exemple.fr"
  );
}
