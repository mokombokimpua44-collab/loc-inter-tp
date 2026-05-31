"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

function PanelInner() {
  const searchParams = useSearchParams();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [input, setInput] = useState("");
  const [log, setLog] = useState<{ role: "user" | "assistant"; text: string }[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    setUrl(searchParams.get("url") ?? "");
    setTitle(searchParams.get("title") ?? "");
    setExcerpt(searchParams.get("excerpt") ?? "");
  }, [searchParams]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const prefix =
      url || title || excerpt
        ? `[Contexte page]\nURL: ${url || "—"}\nTitre: ${title || "—"}\nExtrait: ${(excerpt || "—").slice(0, 4000)}\n\nQuestion: `
        : "";
    const fullUser = prefix + text;
    setInput("");
    setLog((prev) => [...prev, { role: "user", text: fullUser }]);
    setLoading(true);

    try {
      const messages = [...log, { role: "user" as const, text: fullUser }]
        .slice(-18)
        .map((m) => ({ role: m.role, content: m.text }));
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          sessionId: sessionRef.current ?? undefined,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { error?: string }).error ?? res.statusText);
      }
      const reader = res.body?.getReader();
      const dec = new TextDecoder();
      let acc = "";
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = dec.decode(value, { stream: true });
          for (const line of chunk.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const raw = line.slice(6);
            try {
              const obj = JSON.parse(raw) as Record<string, unknown>;
              if (typeof obj.t === "string") acc += obj.t;
              if (typeof obj.correlationId === "string") {
                sessionRef.current = obj.correlationId;
              }
            } catch {
              /* ignore */
            }
          }
        }
      }
      setLog((prev) => [...prev, { role: "assistant", text: acc || "…" }]);
    } catch (e) {
      setLog((prev) => [
        ...prev,
        {
          role: "assistant",
          text: e instanceof Error ? e.message : "Erreur réseau.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex max-h-[min(90vh,720px)] flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
      <div className="space-y-2 text-sm">
        <label className="text-muted-foreground" htmlFor="ctx-url">
          URL (optionnel)
        </label>
        <input
          id="ctx-url"
          className="w-full rounded-md border bg-background px-3 py-2 text-foreground"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
        />
        <label className="text-muted-foreground" htmlFor="ctx-title">
          Titre
        </label>
        <input
          id="ctx-title"
          className="w-full rounded-md border bg-background px-3 py-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="text-muted-foreground" htmlFor="ctx-excerpt">
          Extrait / sélection (max ~4k caractères)
        </label>
        <textarea
          id="ctx-excerpt"
          className="min-h-[100px] w-full rounded-md border bg-background px-3 py-2"
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
        />
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto rounded-md border bg-muted/30 p-3 text-sm">
        {log.length === 0 ? (
          <p className="text-muted-foreground">
            Posez une question : l’assistant utilise le contexte ci-dessus et le catalogue LOC INTER
            TP. Les données sensibles restent côté serveur (pas de fuite inter-clients).
          </p>
        ) : (
          log.map((m, i) => (
            <div
              key={i}
              className={
                m.role === "user"
                  ? "ml-6 rounded-lg bg-primary/10 px-3 py-2"
                  : "mr-6 rounded-lg bg-background px-3 py-2"
              }
            >
              {m.text}
            </div>
          ))
        )}
      </div>
      <div className="flex gap-2">
        <textarea
          className="min-h-[44px] flex-1 resize-none rounded-md border bg-background px-3 py-2"
          placeholder="Votre question…"
          value={input}
          disabled={loading}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => void send()}
          className="shrink-0 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          Envoyer
        </button>
      </div>
    </div>
  );
}

export function ContextualPanel() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
      <PanelInner />
    </Suspense>
  );
}
