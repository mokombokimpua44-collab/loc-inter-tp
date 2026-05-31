"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

const STORAGE_KEY = "locintertp_public_chat_conversation_id";

type Msg = { id: string; role: "user" | "assistant"; text: string };

type ApiOk = {
  success: true;
  traceId: string;
  conversationId: string;
  clientId: string | null;
  reply: string;
  memory: {
    read: { session: number; summaries: number; longTerm: number; policy: number };
    sessionWritten: boolean;
  };
  summarization: { triggered: boolean; summaryKey?: string };
};

export function PublicChatPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [lastMeta, setLastMeta] = useState<ApiOk["memory"] | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const id = localStorage.getItem(STORAGE_KEY);
        if (id) setConversationId(id);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };
    setMessages((m) => [...m, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/public/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message: text,
          context: { surface: "public_chat_page" },
        }),
      });

      const data = (await res.json()) as Record<string, unknown>;

      if (!res.ok || data.success !== true) {
        const err =
          typeof data.error === "string" ? data.error : `Erreur ${res.status}`;
        throw new Error(err);
      }

      const ok = data as unknown as ApiOk;

      setConversationId(ok.conversationId);
      try {
        localStorage.setItem(STORAGE_KEY, ok.conversationId);
      } catch {
        /* ignore */
      }

      setLastMeta(ok.memory);
      setMessages((m) => [
        ...m,
        {
          id: ok.traceId,
          role: "assistant",
          text: ok.reply,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau");
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: "Impossible de joindre l’assistant. Réessayez ou utilisez la page Contact.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [conversationId, input, loading]);

  return (
    <div className="flex min-h-[560px] flex-col rounded-2xl border bg-card shadow-sm">
      <div className="border-b bg-gradient-to-r from-primary/10 to-transparent px-4 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Bot className="size-6" aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Assistant LOC INTER TP</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Conseil matériel, disponibilité et prochaines étapes. Votre conversation est
              mémorisée sur cet appareil pour rester cohérente — connectez-vous pour lier votre
              dossier client si vous avez un compte.
            </p>
            {lastMeta ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Mémoire chargée : {lastMeta.read.longTerm} long terme ·{" "}
                {lastMeta.read.summaries} synthèses · {lastMeta.read.session} session
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ScrollArea className="min-h-[320px] flex-1 p-4 sm:p-6">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Bonjour — de quoi avez-vous besoin pour votre chantier ou votre location en Vendée ?
          </p>
        ) : (
          <ul className="space-y-4">
            {messages.map((m) => (
              <li
                key={m.id}
                className={
                  m.role === "user"
                    ? "ml-8 rounded-2xl bg-primary/10 px-4 py-3 text-sm text-foreground"
                    : "mr-8 rounded-2xl bg-muted/60 px-4 py-3 text-sm text-foreground"
                }
              >
                <span className="sr-only">{m.role === "user" ? "Vous" : "Assistant"}</span>
                <span className="whitespace-pre-wrap">{m.text}</span>
              </li>
            ))}
            {loading ? (
              <li
                className="mr-8 space-y-2 rounded-2xl bg-muted/40 px-4 py-3"
                aria-live="polite"
                aria-busy
              >
                <span className="sr-only">Réponse en cours</span>
                <Skeleton className="h-4 w-full max-w-[min(100%,20rem)] rounded-md" />
                <Skeleton className="h-4 w-full max-w-[min(100%,16rem)] rounded-md" />
              </li>
            ) : null}
            <div ref={bottomRef} />
          </ul>
        )}
      </ScrollArea>

      {error ? (
        <p className="px-4 text-sm text-destructive sm:px-6" role="alert">
          {error}
        </p>
      ) : null}

      <div className="border-t p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <textarea
            className="min-h-[52px] flex-1 resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Écrivez votre message…"
            rows={2}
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
          <Button
            type="button"
            size="lg"
            className="w-full shrink-0 gap-2 sm:w-auto"
            disabled={loading || !input.trim()}
            aria-busy={loading}
            onClick={() => void send()}
          >
            <Send className="size-7 shrink-0" aria-hidden />
            {loading ? "Envoi…" : "Envoyer"}
          </Button>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          <Link href="/contact" className="underline underline-offset-4">
            Contact humain
          </Link>
          {" · "}
          <Link href="/catalogue" className="underline underline-offset-4">
            Catalogue
          </Link>
          {" · "}
          <Link href="/entree" className="underline underline-offset-4">
            Changer de parcours
          </Link>
        </p>
      </div>
    </div>
  );
}
