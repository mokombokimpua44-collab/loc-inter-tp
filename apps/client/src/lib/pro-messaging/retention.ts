import { PRO_MESSAGING_RETENTION_MONTHS } from "./constants";

/** @deprecated alias — utiliser `nextProRetentionExpiresAt` */
export function addRetentionMonths(from: Date = new Date(), months = PRO_MESSAGING_RETENTION_MONTHS): Date {
  const d = new Date(from.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Prolonge la fenêtre RGPD à partir d’une date d’activité (messages / offres). */
export function nextProRetentionExpiresAt(from = new Date()): Date {
  return addRetentionMonths(from, PRO_MESSAGING_RETENTION_MONTHS);
}
