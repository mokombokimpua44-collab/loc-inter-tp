"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Role = "user" | "assistant";

type Msg = { role: Role; content: string };

const ENGINS: Record<string, string> = {
  "nacelle paris":
    "🟢 **ATM Levage** — **280 €**/j (~3 km) — 01 23 45 67 89",
  "pelle nantes":
    "🟢 **Serviloc** — **450 €**/j — dispo demain — 02 98 76 54 32",
  "grue marseille":
    "🟢 NFS araignée — 220 €/j — 18 m — 04 56 78 90 12",
  "bulldozer lyon":
    "🟡 BigMat — 650 €/j — délai ~48 h — 04 72 34 56 78",
};

async function processBTPQuery(raw: string): Promise<string> {
  await new Promise((r) => window.setTimeout(r, 350));
  const query = raw.toLowerCase().normalize("NFD").trim();

  const hits: string[] = [];
  for (const [key, line] of Object.entries(ENGINS)) {
    if (query.includes(key) || key.split(/\s+/).every((w) => query.includes(w))) {
      hits.push(line);
    }
  }
  if (hits.length > 0) {
    return [...new Set(hits)].join("\n");
  }

  if (/\bsiret\b|\bentreprise\b|\bvérif\b/i.test(raw)) {
    return [
      "✅ Vérif **LOC INTER TP** — contrôle entreprise / SIRET secteur BTP (démo).",
      "Production : route `/api/fr/entreprise/verify-btp` + jeton API Entreprise.",
    ].join("\n");
  }

  if (/\bmarge\b/i.test(raw)) {
    return "💰 **420 €** de marge (**50 %**) — exemple démo LOC INTER TP (base nacelle 3 j @ 840 € TTC vs charges).";
  }

  if (/\bdevis\b|\blocation\b/i.test(raw)) {
    return [
      "💰 Devis / location — passez par le **catalogue** ou un conseiller pour un chiffrage contractuel.",
      "Indicatif marge démo : **420 €** (**50 %**) sur scénario nacelle 3 j.",
    ].join("\n");
  }

  return [
    "🔍 **Essayez par exemple :**",
    "• Engins : « nacelle paris », « pelle nantes », « grue marseille », « bulldozer lyon »",
    "• Entreprise : « vérif SIRET »",
    "• Chiffrage : « devis nacelle » ou « marge »",
  ].join("\n");
}

export default function PerplexityBTPChatbot() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "🤖 Assistant LOC INTER TP\nTapez « nacelle paris » ou « pelle nantes », ou demandez une vérif entreprise / un devis.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const response = await processBTPQuery(text);
      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 shadow-xl">
      <div className="mb-6 text-center">
        <h2 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-2xl font-bold text-transparent">
          LOC INTER TP
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Engins · entreprise · devis (démo locale)
        </p>
      </div>

      <div className="mb-4 h-96 space-y-3 overflow-y-auto rounded-xl bg-muted/50 p-4">
        {messages.map((msg, i) => (
          <div
            key={`${msg.role}-${i}`}
            className={cn(
              "flex",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl p-3 text-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card shadow-sm"
              )}
            >
              <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
            </div>
          </div>
        ))}
        {loading ? (
          <p className="text-muted-foreground text-xs">Traitement…</p>
        ) : null}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nacelle Paris ? SIRET ? Devis…"
          className="min-h-11 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          disabled={loading}
          aria-label="Message"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Envoyer
        </Button>
      </form>
    </div>
  );
}
