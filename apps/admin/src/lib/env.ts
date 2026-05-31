import { getSiteUrl } from "@/lib/site-url";

export function getPublicEnv() {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    siteUrl: getSiteUrl(),
  };
}

export function hasSupabase() {
  const e = getPublicEnv();
  return Boolean(e.supabaseUrl && e.supabaseAnonKey);
}
