export const CHANTIER_STORAGE_KEY = "locintertp-chantier";

export type ChantierPayload = {
  q?: string;
  ville?: string;
  start?: string;
  end?: string;
};

export function persistChantier(p: ChantierPayload): void {
  if (typeof window === "undefined") return;
  try {
    const empty = !p.q?.trim() && !p.ville?.trim() && !p.start && !p.end;
    if (empty) {
      sessionStorage.removeItem(CHANTIER_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(CHANTIER_STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* quota / private mode */
  }
}

export function readChantier(): ChantierPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CHANTIER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ChantierPayload;
  } catch {
    return null;
  }
}
