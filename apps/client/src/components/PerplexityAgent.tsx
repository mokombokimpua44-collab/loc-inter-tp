"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { executeCode, fetchSupabase, searchWeb } from "@/lib/tools";

/**
 * Démo « agent » : enchaîne recherche web + lecture catalogue Supabase.
 * L’exécution de code reste explicitement désactivée côté client.
 */
export default function PerplexityAgent() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAgent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;

    setLoading(true);
    setError(null);
    setResponse("");
    setToolsUsed([]);

    const used: string[] = [];
    const parts: string[] = [];

    try {
      const web = await searchWeb(q);
      used.push("searchWeb");
      if (web.snippets.length) {
        parts.push("**Recherche**\n" + web.snippets.join("\n\n"));
        if (web.sources.length) {
          parts.push("Sources : " + web.sources.slice(0, 3).join(" · "));
        }
      }

      const catalog = await fetchSupabase("tools", { limit: 5 });
      used.push("fetchSupabase");
      if (catalog.ok && Array.isArray(catalog.rows)) {
        parts.push(
          `**Catalogue (extrait)** — ${catalog.rows.length} ligne(s) matériel.`
        );
      } else if (catalog.error) {
        parts.push(`**Catalogue** — ${catalog.error}`);
      }

      const exec = await executeCode("return 0");
      used.push("executeCode");
      parts.push(
        exec.ok && exec.output
          ? `**Code** — ${exec.output}`
          : `**Code** — ${exec.error ?? "indisponible"}`
      );

      setToolsUsed(used);
      setResponse(parts.filter(Boolean).join("\n\n"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="mx-auto max-w-2xl space-y-4 rounded-xl border bg-card p-4 shadow-sm"
      aria-labelledby="perplexity-agent-title"
    >
      <h2 id="perplexity-agent-title" className="text-lg font-semibold">
        Agent (recherche + catalogue)
      </h2>
      <p className="text-muted-foreground text-sm">
        Test des outils <code className="text-xs">searchWeb</code>,{" "}
        <code className="text-xs">fetchSupabase</code>,{" "}
        <code className="text-xs">executeCode</code> (bloqué).
      </p>

      <form onSubmit={runAgent} className="flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex. nacelle articulée Vendée"
          className="min-h-11 flex-1 rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          disabled={loading}
          aria-label="Requête"
        />
        <Button type="submit" disabled={loading || !query.trim()}>
          {loading ? "Traitement…" : "Lancer"}
        </Button>
      </form>

      {toolsUsed.length > 0 ? (
        <p className="text-muted-foreground text-xs">
          Outils : {toolsUsed.join(" → ")}
        </p>
      ) : null}

      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : null}

      {response ? (
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">
          {response}
        </pre>
      ) : null}
    </section>
  );
}
