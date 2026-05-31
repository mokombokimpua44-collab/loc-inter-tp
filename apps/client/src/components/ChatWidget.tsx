"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

type ChatOk = {
  success: true;
  conversationId: string;
  reply: string;
};

const STORAGE_KEY = "locintertp_chatwidget_conversation_id";

/**
 * Widget chat minimal : ouverture, focus dans le champ, envoi (POST /api/chatbot).
 */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Bonjour. Posez votre question sur la location de matériel — je vous réponds ici.",
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);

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
    if (!open) return;
    const t = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(t);
  }, [open]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setLoading(true);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message: text,
          context: { surface: "chat_widget" },
        }),
      });

      const data = (await res.json()) as Record<string, unknown>;

      if (!res.ok || data.success !== true) {
        const err =
          typeof data.error === "string" ? data.error : `Erreur ${res.status}`;
        throw new Error(err);
      }

      const ok = data as unknown as ChatOk;
      setConversationId(ok.conversationId);
      try {
        localStorage.setItem(STORAGE_KEY, ok.conversationId);
      } catch {
        /* ignore */
      }

      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            String(ok.reply ?? "").trim() ||
            "Réponse vide. Reformulez votre question.",
        },
      ]);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Erreur réseau ou serveur indisponible.";
      setMessages([
        ...next,
        {
          role: "assistant",
          content: `Impossible de répondre pour le moment (${msg}).`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [conversationId, input, loading, messages]);

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2">
      {open && (
        <div
          className={cn(
            "flex max-h-[min(72vh,480px)] w-[min(100vw-2rem,22rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-xl ring-1 ring-foreground/10",
            "sm:w-[24rem]"
          )}
          role="dialog"
          aria-label="Chat"
        >
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
            <p className="text-sm font-semibold">Assistant</p>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="shrink-0"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3 text-sm">
            {messages.map((m, i) => (
              <div
                key={`${m.role}-${i}`}
                className={cn(
                  "rounded-lg px-2 py-1.5",
                  m.role === "user"
                    ? "ml-6 bg-primary text-primary-foreground"
                    : "mr-6 bg-muted"
                )}
              >
                {m.content}
              </div>
            ))}
            {loading ? (
              <p className="text-muted-foreground text-xs">Réponse en cours…</p>
            ) : null}
          </div>

          <div className="flex gap-2 border-t p-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder="Votre message…"
              className="min-h-10 flex-1 rounded-md border bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
              disabled={loading}
              aria-label="Message"
            />
            <Button
              type="button"
              size="icon"
              onClick={() => void send()}
              disabled={loading || !input.trim()}
              aria-label="Envoyer"
            >
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <Button
        type="button"
        size="icon"
        className="size-12 rounded-full shadow-lg"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Réduire le chat" : "Ouvrir le chat"}
      >
        <MessageCircle className="size-6" />
      </Button>
    </div>
  );
}
