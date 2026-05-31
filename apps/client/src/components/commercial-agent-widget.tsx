"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Briefcase, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";
import { formatEUR } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CommercialUiPayload } from "@/lib/ai/commercial-ui";

const STORAGE_KEY = "locintertp_commercial_conversation_id";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  ui?: CommercialUiPayload | null;
};

type ApiRow = {
  id: string;
  role: string;
  content: string;
  metadata?: { ui?: CommercialUiPayload | null } | null;
};

function AssistantBody({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const bold = part.match(/^\*\*([^*]+)\*\*$/);
        if (bold) {
          return (
            <strong key={i} className="font-semibold text-foreground">
              {bold[1]}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export function CommercialAgentWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrating, setHydrating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    if (!hasSupabase()) {
      const t = window.setTimeout(() => setReady(true), 0);
      return () => window.clearTimeout(t);
    }
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      setLoggedIn(Boolean(data.user?.id));
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setLoggedIn(Boolean(session?.user?.id));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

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
  }, [messages, loading, open]);

  const loadHistory = useCallback(async () => {
    if (!loggedIn) return;
    setHydrating(true);
    setError(null);
    try {
      let cid: string | null = conversationIdRef.current;
      if (!cid) {
        try {
          cid = localStorage.getItem(STORAGE_KEY);
        } catch {
          cid = null;
        }
      }
      const qs = cid ? `?conversationId=${encodeURIComponent(cid)}` : "";
      const res = await fetch(`/api/ai/commercial${qs}`);
      const data = (await res.json()) as {
        conversationId?: string | null;
        messages?: ApiRow[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Impossible de charger l’historique.");
      }
      if (data.conversationId) {
        setConversationId(data.conversationId);
        try {
          localStorage.setItem(STORAGE_KEY, data.conversationId);
        } catch {
          /* ignore */
        }
      }
      const rows = data.messages ?? [];
      setMessages(
        rows
          .filter((r) => r.role === "user" || r.role === "assistant")
          .map((r) => ({
            id: r.id,
            role: r.role as "user" | "assistant",
            text: r.content,
            ui:
              r.role === "assistant"
                ? (r.metadata?.ui as CommercialUiPayload | null | undefined)
                : undefined,
          }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setHydrating(false);
    }
  }, [loggedIn]);

  useEffect(() => {
    if (!open || !loggedIn) return;
    const t = window.setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open, loggedIn, loadHistory]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || !loggedIn) return;
    setInput("");
    setError(null);
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };
    const assistantId = crypto.randomUUID();
    const history = [...messages, userMsg];
    setMessages([
      ...history,
      { id: assistantId, role: "assistant", text: "", ui: null },
    ]);
    setLoading(true);

    try {
      const payload = {
        messages: history.map((x) => ({ role: x.role, content: x.text })),
        conversationId: conversationId ?? undefined,
      };
      const res = await fetch("/api/ai/commercial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `Erreur ${res.status}`);
      }

      const reader = res.body?.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let acc = "";
      let lastUi: CommercialUiPayload | null = null;
      let newConvId = conversationId;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const blocks = buf.split("\n\n");
          buf = blocks.pop() ?? "";
          for (const block of blocks) {
            for (const line of block.split("\n")) {
              if (!line.startsWith("data: ")) continue;
              try {
                const obj = JSON.parse(line.slice(6)) as Record<string, unknown>;
                if (typeof obj.correlationId === "string") {
                  newConvId = obj.correlationId;
                }
                if (typeof obj.t === "string") {
                  acc += obj.t;
                  setMessages((m) =>
                    m.map((row) =>
                      row.id === assistantId
                        ? { ...row, text: acc }
                        : row
                    )
                  );
                }
                if (obj.done === true) {
                  if (obj.ui && typeof obj.ui === "object") {
                    lastUi = obj.ui as CommercialUiPayload;
                  }
                  if (typeof obj.error === "string") {
                    setError(obj.error);
                  }
                }
              } catch {
                /* ignore ligne SSE invalide */
              }
            }
          }
        }
      }

      if (newConvId) {
        setConversationId(newConvId);
        try {
          localStorage.setItem(STORAGE_KEY, newConvId);
        } catch {
          /* ignore */
        }
      }

      setMessages((m) =>
        m.map((row) =>
          row.id === assistantId
            ? {
                ...row,
                text:
                  acc.trim().length > 0
                    ? acc
                    : "Réponse vide. Reformulez votre question.",
                ui: lastUi,
              }
            : row
        )
      );
    } catch (e) {
      const msg =
        e instanceof Error
          ? e.message
          : "Une erreur réseau est survenue. Réessayez.";
      setError(msg);
      setMessages((m) =>
        m.map((row) =>
          row.id === assistantId
            ? {
                ...row,
                text: `Nous n’avons pas pu finaliser la réponse (${msg}).`,
              }
            : row
        )
      );
    } finally {
      setLoading(false);
    }
  }, [conversationId, input, loading, loggedIn, messages]);

  if (!ready || !loggedIn || pathname === "/chat") {
    return null;
  }

  return (
    <>
      <div
        className={cn(
          "fixed right-4 z-[101] flex flex-col items-end gap-2",
          "bottom-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:bottom-28"
        )}
      >
        {open && (
          <div
            className={cn(
              "flex max-h-[min(78vh,620px)] w-[min(100vw-2rem,26rem)] flex-col overflow-hidden rounded-2xl border-2 border-foreground/20 bg-card shadow-2xl",
              "ring-2 ring-accent-orange/30"
            )}
            role="dialog"
            aria-label="Agent commercial LOCINTER.TP"
          >
            <div className="flex items-center justify-between gap-2 border-b-2 border-foreground/15 bg-accent-orange px-4 py-3 text-lg font-semibold text-white">
              <div className="min-w-0">
                <p className="leading-tight">Agent commercial</p>
                <p className="text-base font-medium opacity-95">
                  Stock, résas & revenus
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-white hover:bg-white/15"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
              >
                <X className="size-7" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4">
              {hydrating ? (
                <div className="space-y-2" aria-busy>
                  <Skeleton className="h-6 w-2/3 rounded-md" />
                  <Skeleton className="h-20 w-full rounded-xl" />
                </div>
              ) : null}
              {messages.length === 0 && !hydrating ? (
                <p className="text-lg leading-relaxed text-foreground">
                  Posez une question sur le matériel disponible, vos réservations
                  ou vos revenus (données indicatives).
                </p>
              ) : null}
              {messages.map((m) => (
                <div key={m.id}>
                  <div
                    className={cn(
                      "rounded-2xl border-2 px-4 py-3 text-lg leading-relaxed",
                      m.role === "user"
                        ? "ml-6 border-primary/40 bg-primary/15 text-foreground"
                        : "mr-4 border-foreground/20 bg-background text-foreground shadow-sm"
                    )}
                  >
                    <span className="sr-only">
                      {m.role === "user" ? "Vous" : "Assistant"}
                    </span>
                    {m.role === "assistant" ? (
                      <AssistantBody text={m.text} />
                    ) : (
                      <span className="whitespace-pre-wrap">{m.text}</span>
                    )}
                  </div>
                  {m.role === "assistant" && m.ui?.equipmentCards?.length ? (
                    <ul className="mt-3 grid gap-3">
                      {m.ui.equipmentCards.map((c) => (
                        <li
                          key={c.slug}
                          className="rounded-xl border-2 border-foreground/20 bg-card p-4"
                        >
                          <p className="text-lg font-semibold text-foreground">
                            {c.title}
                          </p>
                          {c.pricePerDayCents != null ? (
                            <p className="mt-1 text-base text-muted-foreground">
                              {formatEUR(c.pricePerDayCents)} / jour (indicatif)
                            </p>
                          ) : null}
                          {c.stockStatus ? (
                            <p className="text-base text-muted-foreground">
                              Stock : {c.stockStatus}
                            </p>
                          ) : null}
                          {c.note ? (
                            <p className="mt-2 text-base text-foreground">
                              {c.note}
                            </p>
                          ) : null}
                          <Link
                            href={`/outil/${encodeURIComponent(c.slug)}`}
                            className="mt-3 inline-flex min-h-12 items-center text-lg font-semibold text-primary underline underline-offset-4"
                          >
                            Voir la fiche
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {m.role === "assistant" && m.ui?.bookingLinks?.length ? (
                    <div className="mt-3 flex flex-col gap-2">
                      {m.ui.bookingLinks.map((l, i) => (
                        <Link
                          key={`${l.href}-${i}`}
                          href={l.href}
                          className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary/40 bg-primary/10 px-4 text-lg font-semibold text-primary"
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  {m.role === "assistant" && m.ui?.revenueSummary ? (
                    <div className="mt-3 rounded-xl border-2 border-foreground/25 bg-muted/50 p-4">
                      <p className="text-lg font-semibold text-foreground">
                        {m.ui.revenueSummary.monthLabel}
                      </p>
                      <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                        {formatEUR(m.ui.revenueSummary.totalTtcCents)} TTC
                      </p>
                      <p className="mt-1 text-base text-muted-foreground">
                        {m.ui.revenueSummary.reservationCount} réservation(s)
                        concernée(s)
                      </p>
                      {m.ui.revenueSummary.note ? (
                        <p className="mt-2 text-base text-foreground">
                          {m.ui.revenueSummary.note}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
              {loading ? (
                <div
                  className="mr-4 space-y-2 rounded-2xl border-2 border-dashed border-foreground/25 bg-muted/40 px-4 py-3"
                  aria-live="polite"
                  aria-busy
                >
                  <span className="sr-only">L’agent rédige</span>
                  <Skeleton className="h-4 w-full max-w-[18rem] rounded-md" />
                  <Skeleton className="h-4 w-full max-w-[14rem] rounded-md" />
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>

            {error ? (
              <p className="border-t border-destructive/30 bg-destructive/10 px-4 py-2 text-lg text-destructive">
                {error}
              </p>
            ) : null}

            <div className="border-t-2 border-foreground/10 p-3">
              <div className="flex gap-2">
                <textarea
                  className="min-h-[56px] flex-1 resize-none rounded-xl border-2 border-input bg-background px-4 py-3 text-lg text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent-orange"
                  placeholder="Ex. Quel engin dispo la semaine prochaine ?"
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
                  size="icon"
                  className="size-14 shrink-0 self-end bg-accent-orange text-white hover:opacity-90"
                  disabled={loading || !input.trim()}
                  aria-label="Envoyer"
                  onClick={() => void send()}
                >
                  <Send className="size-7" />
                </Button>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          className={cn(
            "flex size-16 shrink-0 items-center justify-center rounded-full shadow-xl transition-transform active:scale-[0.98]",
            "bg-accent-orange text-white ring-2 ring-white/80 hover:opacity-95"
          )}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={
            open ? "Fermer l’agent commercial" : "Ouvrir l’agent commercial"
          }
        >
          {open ? <X className="size-8" /> : <Briefcase className="size-8" />}
        </button>
      </div>
    </>
  );
}
