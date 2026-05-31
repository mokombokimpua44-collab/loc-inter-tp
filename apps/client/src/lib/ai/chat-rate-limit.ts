/**
 * Rate limiting léger par clé (IP ou session). Suffisant pour un premier niveau de protection.
 * Sur plusieurs instances serverless, chaque nœud a son propre compteur — ajoutez un store Redis/KV en prod si besoin.
 */
const buckets = new Map<string, number[]>();

function prune(key: string, windowMs: number, now: number) {
  const arr = buckets.get(key) ?? [];
  const next = arr.filter((t) => now - t < windowMs);
  buckets.set(key, next);
  return next;
}

export function chatRateLimit(
  key: string,
  max: number,
  windowMs: number
): { ok: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const recent = prune(key, windowMs, now);
  if (recent.length >= max) {
    const oldest = recent[0]!;
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    return { ok: false, retryAfterSec: Math.max(1, retryAfterSec) };
  }
  recent.push(now);
  buckets.set(key, recent);
  return { ok: true };
}

export function getRequesterKey(req: Request): string {
  const h = req.headers;
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]!.trim() || "unknown";
  }
  const real = h.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}
