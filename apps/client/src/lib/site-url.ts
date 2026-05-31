/**
 * Canonical public site URL (metadata, Stripe redirects, devis public links, sitemap).
 *
 * - Local: set `NEXT_PUBLIC_SITE_URL` in `.env.local` (e.g. http://localhost:3000) or rely on `PORT` / default 3000.
 * - Vercel: set `NEXT_PUBLIC_SITE_URL` to your canonical domain (https://…) for stable SEO and callbacks.
 *   If omitted, `VERCEL_URL` is used at runtime on the server; on the client, `window.location.origin` is used when env is missing.
 */
function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return stripTrailingSlash(explicit);

  if (typeof window !== "undefined" && window.location?.origin) {
    return stripTrailingSlash(window.location.origin);
  }

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "");
    return `https://${host}`;
  }

  const port = process.env.PORT ?? "3000";
  return `http://localhost:${port}`;
}
