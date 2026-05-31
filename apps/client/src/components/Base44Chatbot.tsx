"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

type CatalogueTool = {
  slug: string;
  title: string;
  description: string | null;
  category: string;
  price_per_day_cents: number;
};

function formatJour(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export default function Base44Chatbot() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Tapez un mot-clé (ex. nacelle, visseuse, Paris) pour interroger le catalogue du tenant courant — même périmètre que la page Catalogue.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    const raw = input.trim();
    if (!raw || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: raw }]);
    setLoading(true);

    try {
      const params = new URLSearchParams({
        q: raw,
        limit: "15",
        offset: "0",
      });
      const res = await fetch(`/api/catalogue?${params.toString()}`, {
        method: "GET",
        credentials: "same-origin",
      });
      const data = (await res.json()) as {
        tools?: CatalogueTool[];
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.error ?? `Erreur catalogue (${res.status}).`,
          },
        ]);
        return;
      }

      const tools = data.tools ?? [];
      const lines =
        tools.length === 0
          ? [
              "Aucune fiche publiée pour cette recherche sur ce tenant.",
              "Vérifiez les données dans public.tools (catalogue) ou essayez un autre mot-clé.",
            ].join("\n")
          : tools
              .map(
                (t) =>
                  `• ${t.title} — ${formatJour(t.price_per_day_cents)}/j — cat. ${t.category}\n  → /outil/${t.slug}`
              )
              .join("\n\n");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `${tools.length} résultat(s) :\n\n${lines}`,
        },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            e instanceof Error
              ? `Erreur réseau : ${e.message}`
              : "Erreur réseau inattendue.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 shadow-xl">
      <p className="mb-4 text-center text-xs text-muted-foreground">
        Locuteur catalogue — API{" "}
        <code className="rounded bg-muted px-1 py-0.5">GET /api/catalogue</code>{" "}
        (filtrage tenant comme le catalogue public).
      </p>

      <div className="mb-4 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-muted/50 p-4">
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
                "max-w-[92%] rounded-2xl p-3 text-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card shadow-sm"
              )}
            >
              <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="nacelle, visseuse…"
          disabled={loading}
          className="min-h-11 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Recherche catalogue"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          {loading ? "…" : "Rechercher"}
        </Button>
      </form>
    </div>
  );
}
