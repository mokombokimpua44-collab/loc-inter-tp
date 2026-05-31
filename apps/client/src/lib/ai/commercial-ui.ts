export type CommercialEquipmentCard = {
  slug: string;
  title: string;
  pricePerDayCents?: number;
  stockStatus?: string;
  note?: string;
};

export type CommercialBookingLink = {
  href: string;
  label: string;
  reservationId?: string;
};

export type CommercialRevenueSummary = {
  monthLabel: string;
  totalTtcCents: number;
  reservationCount: number;
  note?: string;
};

export type CommercialUiPayload = {
  equipmentCards?: CommercialEquipmentCard[];
  bookingLinks?: CommercialBookingLink[];
  revenueSummary?: CommercialRevenueSummary;
};

/** Pendant le streaming : masque la dernière ligne si c’est (ou commence) `JSON_UI:`. */
export function streamingCommercialVisiblePrefix(raw: string): string {
  const idx = raw.lastIndexOf("\n");
  const lastLine = idx === -1 ? raw : raw.slice(idx + 1);
  if (lastLine.startsWith("JSON_UI")) {
    return idx === -1 ? "" : raw.slice(0, idx).trimEnd();
  }
  const marker = "JSON_UI:";
  if (lastLine.length > 0 && marker.startsWith(lastLine)) {
    return idx === -1 ? "" : raw.slice(0, idx).trimEnd();
  }
  return raw;
}

export function splitCommercialResponse(raw: string): {
  displayText: string;
  ui: CommercialUiPayload | null;
} {
  const trimmed = raw.trimEnd();
  const idx = trimmed.lastIndexOf("\n");
  const lastLine = idx === -1 ? trimmed : trimmed.slice(idx + 1);
  if (!lastLine.startsWith("JSON_UI:")) {
    return { displayText: trimmed, ui: null };
  }
  try {
    const ui = JSON.parse(lastLine.slice(8).trim()) as CommercialUiPayload;
    const displayText = (idx === -1 ? "" : trimmed.slice(0, idx)).trimEnd();
    return { displayText, ui };
  } catch {
    return { displayText: trimmed, ui: null };
  }
}
