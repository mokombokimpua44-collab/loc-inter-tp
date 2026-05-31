/**
 * LOC INTER TP — Tailwind v4 : les couleurs et le thème vivent dans `src/app/globals.css` (@theme inline).
 * Ce fichier sert de référence pour l’IDE et les outils qui attendent encore un config à la racine de l’app.
 *
 * Tokens marque :
 * - primary-blue  #1B4F8A  (via --primary / bg-primary, surchargé par tenant sur <html>)
 * - accent-orange #E07B39  (bg-accent-orange, variant bouton/badge `cta`)
 * - surface-warm  #F5F4F1  (bg-surface-warm, --background)
 * - text-body     #1A1A1A  (bg-text-body / text-text-body si besoin explicite)
 * - text-muted    #6B6B6B  (text-text-muted)
 * - success #16A34A | warning #D97706 | danger #DC2626
 */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
};
