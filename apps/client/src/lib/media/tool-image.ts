import { defaultToolFallbackImage } from "@/lib/media/unsplash";

/**
 * Normalise une URL d’image outil (chaînes vides, chemins relatifs, clés bucket Supabase).
 */
export function normalizeToolImageSrc(
  raw: string,
  options?: { supabasePublicUrl?: string }
): string | null {
  const s = raw.trim();
  if (!s) return null;

  const supabaseBase = options?.supabasePublicUrl?.replace(/\/$/, "") ?? "";

  if (s.startsWith("blob:") || s.startsWith("data:")) {
    return s;
  }

  if (s.startsWith("//")) {
    return `https:${s}`;
  }

  // Chemin relatif / clé bucket seule
  if (!/^https?:\/\//i.test(s) && supabaseBase) {
    const path = s.replace(/^\/+/, "");
    if (path && !path.includes("://")) {
      return `${supabaseBase}/storage/v1/object/public/${path}`;
    }
  }

  return s;
}

export function pickToolImageUrl(
  images: string[] | null | undefined,
  fallback: string = defaultToolFallbackImage(),
  options?: { supabasePublicUrl?: string }
): string {
  for (const raw of images ?? []) {
    const n = normalizeToolImageSrc(raw, options);
    if (n) return n;
  }
  return fallback;
}
