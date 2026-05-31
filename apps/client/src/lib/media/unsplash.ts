/**
 * Images Unsplash — URLs vérifiées (plus de 404), paramètres CDN pour rendu net (WebP/AVIF, recadrage, 1600px).
 * Utilisé par le catalogue, les mocks et les migrations SQL (garder aligné).
 */
const Q = "auto=format&fit=crop&w=1600&q=88";

function u(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}?${Q}`;
}

/** Jeu d’images métier : une URL par intention (évite doublons incohérents sur le même visuel « mauvais »). */
export const PRODUCT_IMAGES = {
  nacelleArticulee: u("1504307651254-35680f356dfd"),
  nacelleTelescopique: u("1581094794329-c8112a89af12"),
  nacelleCiseaux: u("1565043666747-69f6646db940"),
  /** Mini-pelle / TP — visuel engin (évite les photos hors sujet). */
  miniPelle: u("1615873968403-89e068629265"),
  enginChantier: u("1559827260-dc66d52bef19"),
  chariotManutention: u("1586528116311-ad8dd3c8310d"),
  compactageRoute: u("1503387762-592deb58ef4e"),
  groupeElectrogene: u("1621905252507-b35492cc74b4"),
  betonniere: u("1621905251189-08b45d6a269e"),
  echafaudage: u("1541888946425-d81bb19240f5"),
  atelierOutils: u("1581578731548-c64695cc6952"),
  aspirateurPro: u("1558618666-fcd25c85cd64"),
  soudure: u("1565193566173-7a0ee3dbe261"),
  plomberieCanalisation: u("1589939705384-5185137a7f0f"),
  pompeEau: u("1585771724684-38269d6639fd"),
  etabliOutils: u("1504148455328-c376907d081c"),
  enginLarge: u("1615873968403-89e068629265"),
} as const;

/** Galerie d’ambiance (hero / bandeau) — clichés équipement, lumière homogène, pas de portraits flous. */
export const DECOR_IMAGES = [
  { src: PRODUCT_IMAGES.echafaudage, alt: "Échafaudage et structure chantier" },
  { src: PRODUCT_IMAGES.nacelleArticulee, alt: "Nacelle et équipement d’élévation" },
  { src: PRODUCT_IMAGES.miniPelle, alt: "Mini-pelle sur chantier" },
  { src: PRODUCT_IMAGES.compactageRoute, alt: "Compactage et enrobé" },
  { src: PRODUCT_IMAGES.atelierOutils, alt: "Atelier et outillage professionnel" },
  { src: PRODUCT_IMAGES.nacelleTelescopique, alt: "Engins de levage et TP" },
  { src: PRODUCT_IMAGES.pompeEau, alt: "Matériel arrosage et pompage" },
  { src: PRODUCT_IMAGES.groupeElectrogene, alt: "Groupe électrogène chantier" },
  { src: PRODUCT_IMAGES.enginChantier, alt: "Engin de chantier" },
  { src: PRODUCT_IMAGES.betonniere, alt: "Béton et matériaux" },
  { src: PRODUCT_IMAGES.chariotManutention, alt: "Manutention et chariot élévateur" },
  { src: PRODUCT_IMAGES.soudure, alt: "Poste à souder et atelier" },
] as const;

export function defaultToolFallbackImage(): string {
  return PRODUCT_IMAGES.nacelleArticulee;
}
