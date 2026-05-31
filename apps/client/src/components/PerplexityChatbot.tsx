"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Role = "user" | "assistant";

type ChatMessage = { role: Role; content: string };

const ENGINS: Record<string, string> = {
  "nacelle paris": "ATM Levage 280 €/j — 3 km",
  "pelle nantes": "Serviloc 450 €/j — dispo",
  "grue marseille": "NFS 220 €/j — grue araignée",
};

/** Recherche engins France (simulation type Perplexity). */
async function searchBTP(query: string): Promise<string> {
  await new Promise((r) => window.setTimeout(r, 400));
  const q = query.toLowerCase().normalize("NFD").trim();

  for (const [key, value] of Object.entries(ENGINS)) {
    if (q.includes(key) || key.includes(q)) {
      return value;
    }
  }
  const loose = Object.entries(ENGINS).find(
    ([key]) => key.split(/\s+/).every((w) => q.includes(w))
  );
  if (loose) return loose[1];

  return "Engins trouvés près de vous — précisez ville et matériel (nacelle, pelle, grue).";
}

function calculMarge(prix: number, cout: number): string {
  if (!Number.isFinite(prix) || !Number.isFinite(cout) || prix <= 0) {
    return "Indiquez deux nombres valides : prix et coût (ex. « marge 800 500 »).";
  }
  const marge = prix - cout;
  const pct = Math.round((1 - cout / prix) * 100);
  return `Marge : ${marge.toFixed(0)} € (${pct >= 0 ? pct : 0} %).`;
}

function annoncesProches(ville: string): string {
  const v = ville.trim();
  if (!v) return "Indiquez une ville.";
  return `${v} : 5 pros BTP actifs dans la zone — demandez un devis détaillé.`;
}

function detectNumbers(text: string): { a: number; b: number } | null {
  const nums = text.match(/\d+(?:[.,]\d+)?/g);
  if (!nums || nums.length < 2) return null;
  const a = Number(nums[0].replace(",", "."));
  const b = Number(nums[1].replace(",", "."));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { a, b };
}

async function runToolsTurn(userText: string): Promise<string> {
  const t = userText.trim();
  const lower = t.toLowerCase();

  if (
    /\bmarge\b|rémunération|rentabilité/i.test(t) ||
    (detectNumbers(t) && /\d/.test(t))
  ) {
    const n = detectNumbers(t);
    if (n) return calculMarge(Math.max(n.a, n.b), Math.min(n.a, n.b));
  }

  if (
    /\b(proche|proches|annonces?|btp actifs?)\b/i.test(t) ||
    /^[a-zàâäéèêëïîôùûç\s'-]{2,40}$/i.test(t)
  ) {
    const villeMatch = t.match(
      /\b(?:à|vers|sur|près de|près d’)\s+([a-zàâäéèêëïîôùûç'-]{2,40})/i
    );
    const ville = villeMatch?.[1]?.trim() ?? (t.length < 35 ? t : "");
    if (ville.length >= 2 && !/\bnacelle\b|\bpelle\b|\bgrue\b/i.test(t)) {
      return annoncesProches(ville);
    }
    if (/\bannonces?\s+proches?\b/i.test(lower)) {
      const city = t.replace(/.*?(\d.+)?$/i, "").replace(/annonces? proches?/gi, "").trim();
      if (city.length >= 2) return annoncesProches(city);
    }
  }

  return searchBTP(t);
}

export default function PerplexityChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Je combine recherche **BTP**, **marge** et **annonces proches**. Essayez : « nacelle Paris », « pelle Nantes », « marge 800 600 », ou « annonces proches La Roche-sur-Yon ».",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const reply = await runToolsTurn(text);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Une erreur est survenue. Réessayez dans un instant.",
        },
      ]);
    } finally {
      setLoading(false);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  return (
    <section
      className="mx-auto flex max-w-lg flex-col rounded-2xl border bg-card shadow-md"
      aria-label="Assistant Perplexity BTP"
    >
      <div className="rounded-t-2xl bg-gradient-to-r from-slate-800 to-orange-600 px-4 py-3">
        <p className="text-sm font-semibold text-white">LOC INTER TP — assistant outils</p>
      </div>

      <div className="max-h-[min(60vh,22rem)] space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div
            key={`${m.role}-${i}`}
            className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed",
                m.role === "user"
                  ? "bg-orange-500 text-white"
                  : "bg-muted text-foreground"
              )}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading ? (
          <p className="text-muted-foreground text-xs">Analyse des outils…</p>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t p-3"
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="nacelle Paris, marge 800 600…"
          className="min-h-11 flex-1 rounded-xl border bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          disabled={loading}
          aria-label="Message"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Envoyer
        </Button>
      </form>
    </section>
  );
}
