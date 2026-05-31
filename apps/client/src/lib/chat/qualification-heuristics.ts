/**
 * Heuristiques légères pour la qualification chat (widget / démo).
 * Reste déterministe, sans LLM — utilisable côté client et serveur.
 */

export type ContactPref = "phone" | "email" | "either" | null;

const KNOWN_CITIES_RE =
  /\b(la roche[- ]sur[- ]yon|les sables[- ]d['’]olonne|challans|nantes|angers|saumur|le mans|cholet|laval|lemans|vend[eé]e)\b/i;

/** CP français tronqué (4 chiffres) souvent saisi par erreur (ex. 4900 → 49000). */
function normalizeFrenchCpFragment(raw: string): string | null {
  const m = raw.match(/^(\d{4})$/);
  if (!m) return null;
  const d = m[1]!;
  if (!/^[0-9]{4}$/.test(d)) return null;
  return `${d}0`;
}

export function extractEquipment(text: string): string | null {
  const hints: Array<{ re: RegExp; label: string }> = [
    { re: /\b(nacelle)\b/i, label: "nacelle" },
    { re: /\b(mini[- ]?pelle)\b/i, label: "mini‑pelle" },
    { re: /\b(pelle)\b/i, label: "pelle" },
    { re: /\b(benne)\b/i, label: "benne" },
    { re: /\b(compacte?ur|plaque vibrante)\b/i, label: "compactage" },
    { re: /\b(grue)\b/i, label: "grue" },
    { re: /\b(chariot|t[eé]l[eé]scopique)\b/i, label: "chariot/télescopique" },
  ];
  for (const h of hints) {
    if (h.re.test(text)) return h.label;
  }
  return null;
}

export function extractCity(text: string): string | null {
  const mKnown = text.match(KNOWN_CITIES_RE);
  if (mKnown) return mKnown[1]!.toLowerCase();

  const m5 = text.match(/\b(\d{5})\b/);
  if (m5) return `CP ${m5[1]}`;

  const m4 = text.match(/\b(\d{4})\b(?!\d)/);
  if (m4) {
    const cp = normalizeFrenchCpFragment(m4[1]!);
    if (cp) return `CP ${cp}`;
  }

  return null;
}

export function extractDates(text: string): string | null {
  const rangeFull = text.match(
    /\bdu\s+(\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?)\s+au\s+(\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?)\b/i
  );
  if (rangeFull) return `du ${rangeFull[1]} au ${rangeFull[2]}`;

  const rangeDay = text.match(/\bdu\s+(\d{1,2})\s+au\s+(\d{1,2})\b/i);
  if (rangeDay) {
    const a = Number(rangeDay[1]);
    const b = Number(rangeDay[2]);
    if (a >= 1 && a <= 31 && b >= 1 && b <= 31) return `du ${rangeDay[1]} au ${rangeDay[2]}`;
  }

  const dayPair = text.match(/\b(\d{1,2})\s+au\s+(\d{1,2})\b/);
  if (dayPair) {
    const a = Number(dayPair[1]);
    const b = Number(dayPair[2]);
    if (a >= 1 && a <= 31 && b >= 1 && b <= 31) return `${dayPair[1]} au ${dayPair[2]}`;
  }

  const m = text.match(/(\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?)/);
  if (m) return m[1]!;

  const m2 = text.match(/\b(demain|aujourd['’]hui|semaine prochaine|cette semaine)\b/i);
  if (m2) return m2[1]!.toLowerCase();

  const m3 = text.match(/\b(\d+)\s*(jours?|semaines?|mois)\b/i);
  if (m3) return `${m3[1]} ${m3[2]}`.toLowerCase();

  const m4 = text.match(/\b(un|une|1)\s+mois\b/i);
  if (m4) return "1 mois";

  return null;
}

export function extractContactPref(text: string): ContactPref {
  if (/\b(t[eé]l[eé]phone|appel|rappeler)\b/i.test(text)) return "phone";
  if (/\b(email|mail)\b/i.test(text)) return "email";
  if (/\b(peu importe|comme vous voulez|indiff[ée]rent)\b/i.test(text)) return "either";
  return null;
}

export type QualState = {
  equipment: string | null;
  city: string | null;
  dates: string | null;
  contact: ContactPref;
};

export function missingFields(q: QualState): Array<keyof QualState> {
  const missing: Array<keyof QualState> = [];
  if (!q.equipment) missing.push("equipment");
  if (!q.city) missing.push("city");
  if (!q.dates) missing.push("dates");
  if (!q.contact) missing.push("contact");
  return missing;
}

export function mergeQualFromText(base: QualState, text: string): QualState {
  return {
    equipment: base.equipment ?? extractEquipment(text),
    city: base.city ?? extractCity(text),
    dates: base.dates ?? extractDates(text),
    contact: base.contact ?? extractContactPref(text),
  };
}

/** Reconstruit l’état à partir de l’historique (ex. après restauration sessionStorage). */
export function rehydrateQualFromMessages(
  msgs: Array<{ role: string; content: string }>
): QualState {
  let q: QualState = {
    equipment: null,
    city: null,
    dates: null,
    contact: null,
  };
  for (const m of msgs) {
    if (m.role === "user") {
      q = mergeQualFromText(q, m.content);
    }
  }
  return q;
}

export function qualLabel(k: keyof QualState): string {
  switch (k) {
    case "equipment":
      return "Matériel";
    case "city":
      return "Ville";
    case "dates":
      return "Dates";
    case "contact":
      return "Contact";
  }
}
