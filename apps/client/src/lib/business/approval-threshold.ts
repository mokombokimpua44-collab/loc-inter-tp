/** Seuil TTC (centimes) au-delà duquel un devis nécessite validation admin */
export function getApprovalThresholdTtcCents(): number {
  const eur = Number(process.env.ADMIN_APPROVAL_THRESHOLD_EUR ?? "25000");
  if (!Number.isFinite(eur) || eur <= 0) return 25000_00;
  return Math.round(eur * 100);
}
