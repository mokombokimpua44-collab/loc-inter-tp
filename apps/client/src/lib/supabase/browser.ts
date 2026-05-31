"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * Instance unique côté client (équivalent pratique du snippet
 * `createClient(url, key)` avec `@supabase/supabase-js`).
 * À n’importer que depuis des composants `"use client"` ou hooks client.
 *
 * Préférez `createClient()` si vous avez besoin d’une instance par appel (tests, isolation).
 */
let _supabase: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (_supabase) return _supabase;
  _supabase = createClient();
  return _supabase;
}

// Proxy lazy: évite d'instancier Supabase à l'import (prerender/build sans env).
export const supabase = new Proxy({} as ReturnType<typeof createClient>, {
  get(_target, prop: keyof ReturnType<typeof createClient>) {
    const client = getSupabase();
    return client[prop];
  },
});
