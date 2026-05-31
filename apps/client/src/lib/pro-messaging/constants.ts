/** Rétention canal négociation messagerie pro (plan : 4 mois) — prolongée à chaque activité */
export const PRO_MESSAGING_RETENTION_MONTHS = 4;

/** @deprecated — préférer `PRO_MESSAGING_RETENTION_MONTHS` + `nextProRetentionExpiresAt` */
export const PRO_MESSAGING_RETENTION_MS = 120 * 24 * 60 * 60 * 1000;

export const PRO_MESSAGING_SAFETY_HELP_PATH = "/aide/securite-messagerie-pro";

export const PRO_MESSAGING_SAFETY_TITLE =
  "Sécurité — restez sur la plateforme pour payer et facturer";

export const PRO_MESSAGING_SAFETY_BODY =
  "Si un interlocuteur vous propose de poursuivre la négociation, le paiement ou la facturation en dehors de LOC INTER TP, nous vous recommandons de refuser : vous perdez alors la traçabilité et les garde-fous du service. En cas de doute, signalez le comportement et consultez le centre d’aide.";

export const PRO_MESSAGING_SAFETY_BODY_SHORT =
  "Refusez les demandes de paiement ou facturation hors plateforme — préservez la traçabilité.";
