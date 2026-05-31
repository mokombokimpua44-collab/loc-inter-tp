"use client";

import { useRef, useState } from "react";

export function OpsChatPanel() {
  const [input, setInput] = useState("");
  const [log, setLog] = useState<{ role: "user" | "assistant"; text: string }[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const conversationRef = useRef<string | null>(null);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setLog((prev) => [...prev, { role: "user", text }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationRef.current ?? undefined,
          message: text,
          context: { surface: "ops_console" },
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { error?: string }).error ?? res.statusText);
      }
      const j = (await res.json()) as {
        success?: boolean;
        conversationId?: string;
        reply?: string;
        error?: string;
      };
      if (j.success !== true || !j.reply) {
        throw new Error(j.error ?? "Réponse invalide.");
      }
      if (j.conversationId) conversationRef.current = j.conversationId;
      setLog((prev) => [...prev, { role: "assistant", text: j.reply ?? "…" }]);
    } catch (e) {
      setLog((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            e instanceof Error
              ? `Erreur : ${e.message}`
              : "Erreur réseau ou serveur.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex max-h-[70vh] flex-col rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)]">
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {log.length === 0 ? (
          <p className="text-[var(--color-ops-muted)]">
            Posez une question opérationnelle (relances, synthèse dossier, prochaine étape). Mode
            interne : pas d’outils catalogue publics — contexte métier uniquement.
          </p>
        ) : (
          log.map((m, i) => (
            <div
              key={`${i}-${m.role}`}
              className={
                m.role === "user"
                  ? "ml-8 rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-50"
                  : "mr-8 rounded-lg bg-black/30 px-3 py-2 text-gray-200"
              }
            >
              {m.text}
            </div>
          ))
        )}
      </div>
      <div className="border-t border-[var(--color-ops-border)] p-3">
        <div className="flex gap-2">
          <textarea
            className="min-h-[44px] flex-1 resize-none rounded-md border border-[var(--color-ops-border)] bg-black/40 px-3 py-2 text-sm text-white placeholder:text-gray-500"
            placeholder="Votre message…"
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
            className="shrink-0 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
