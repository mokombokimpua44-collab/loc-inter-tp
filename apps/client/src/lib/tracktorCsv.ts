export type TracktorClientRow = Record<string, string>;
export type TracktorEnginRow = Record<string, string>;
export type TracktorHistoriqueRow = Record<string, string>;

export function normalizeDigits(v: string): string {
  return String(v ?? "").replace(/\D/g, "");
}

export function normalizeSiret(v: string): string | null {
  const d = normalizeDigits(v);
  if (d.length === 14) return d;
  return null;
}

export function normalizeEuro(v: string): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const cleaned = s
    .replace(/\s/g, "")
    .replace("€", "")
    .replace(/eur/i, "")
    .replace(",", ".");
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function normalizeDateIso(v: string): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  // accepte YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (!m) return null;
  const dd = String(m[1]).padStart(2, "0");
  const mm = String(m[2]).padStart(2, "0");
  const yyyy = String(m[3]);
  return `${yyyy}-${mm}-${dd}`;
}

