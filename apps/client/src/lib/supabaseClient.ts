import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase « navigateur » au sens Base44 / tutoriels (`createClient` pur).
 * Pour l’auth alignée Next.js + cookies, préférer `@/lib/supabase/browser`.
 */
let _supabase: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (_supabase) return _supabase;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  _supabase = createClient(url, anonKey);
  return _supabase;
}

// Lazy proxy: évite l'instanciation pendant le build/prerender sans env.
export const supabase = new Proxy({} as ReturnType<typeof createClient>, {
  get(_target, prop: keyof ReturnType<typeof createClient>) {
    const client = getSupabase();
    return client[prop];
  },
});
