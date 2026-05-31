import { getSiteUrl } from "@/lib/site-url";

export function getPublicEnv() {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    siteUrl: getSiteUrl(),
    googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "",
    cloudinaryCloud: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "",
    /** Clé publique Stripe (pk_…) — Dashboard → Développeurs → Clés API */
    stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
  };
}

export function hasSupabase() {
  const e = getPublicEnv();
  return Boolean(e.supabaseUrl && e.supabaseAnonKey);
}
