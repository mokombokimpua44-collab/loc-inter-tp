/**
 * Recherche web côté serveur (Serper si clé, sinon démo).
 */
export async function searchWebInternal(query: string): Promise<{
  snippets: string[];
  sources: string[];
}> {
  const q = query.trim();
  const key = process.env.SERP_API_KEY?.trim();

  if (key) {
    try {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": key,
        },
        body: JSON.stringify({ q, num: 5 }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          organic?: { snippet?: string; link?: string }[];
        };
        const organic = data.organic ?? [];
        return {
          snippets: organic
            .map((o) => o.snippet)
            .filter(Boolean)
            .slice(0, 5) as string[],
          sources: organic
            .map((o) => o.link)
            .filter(Boolean)
            .slice(0, 5) as string[],
        };
      }
    } catch {
      /* fallback démo */
    }
  }

  return {
    snippets: [
      `Aperçu local (SERP_API_KEY optionnelle) — « ${q.slice(0, 160)} ».`,
    ],
    sources: [],
  };
}
