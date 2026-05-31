/**
 * Outils « agent » — appellent des routes API internes (pas de secrets côté client).
 */

export type SearchWebResult = {
  snippets: string[];
  sources: string[];
};

export type FetchSupabaseResult = {
  ok: boolean;
  rows: unknown[];
  error?: string;
};

export type ExecuteCodeResult = {
  ok: boolean;
  output?: string;
  error?: string;
};

/** Recherche web (proxy serveur ; démo si aucune clé SERP). */
export async function searchWeb(query: string): Promise<SearchWebResult> {
  const res = await fetch("/api/agent-tools/search-web", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const data = (await res.json()) as SearchWebResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `HTTP ${res.status}`);
  }
  return {
    snippets: data.snippets ?? [],
    sources: data.sources ?? [],
  };
}

/**
 * Lecture Supabase via proxy (tables autorisées uniquement).
 */
export async function fetchSupabase(
  table: string,
  options?: { limit?: number }
): Promise<FetchSupabaseResult> {
  const res = await fetch("/api/agent-tools/supabase", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      table,
      limit: options?.limit ?? 10,
    }),
  });
  return (await res.json()) as FetchSupabaseResult;
}

/**
 * Exécution de code : désactivée par défaut (sécurité).
 * Ne pas brancher d’eval côté navigateur.
 */
export async function executeCode(
  _code: string,
  _language?: string
): Promise<ExecuteCodeResult> {
  void _code;
  void _language;
  return {
    ok: false,
    error:
      "Exécution de code désactivée dans le navigateur pour des raisons de sécurité.",
  };
}
