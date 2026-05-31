/** Plafond d’index pour le stagger des grilles (perf + perception). */
export const CARD_STAGGER_MAX_INDEX = 8;
export const CARD_STAGGER_STEP_SEC = 0.05;

export function cardGridStaggerDelay(index: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return Math.min(index, CARD_STAGGER_MAX_INDEX) * CARD_STAGGER_STEP_SEC;
}

export const springSoft = {
  type: "spring" as const,
  stiffness: 360,
  damping: 32,
};

export const springCard = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
};
