"use client";

import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Role = "user" | "assistant";

type Message = { role: Role; content: string };

type ChatOk = {
  success: true;
  conversationId: string;
  reply: string;
};

const STORAGE_KEY = "locintertp_chatbot_ui_conversation_id";

const MSG_DEFAUT =
  "Je parcours la marketplace… Reformulez (ville, matériel, dates) ou consultez le catalogue.";

/**
 * Suggestions affichées sous le 1er message bot pour amorcer la conversation.
 * Volontairement courtes et orientées "métiers BTP" pour matcher la promesse
 * marketplace nationale.
 */
const PROMPTS_RAPIDES = [
  "Nacelle 14 m Paris",
  "Mini-pelle Nantes",
  "Grue araignée Versailles",
] as const;

/** Réponses vitrine — ordre : combinaisons spécifiques d'abord, puis mots-clés. */
function reponseSimulationLocale(message: string): { text: string; matched: boolean } {
  const lower = message.toLowerCase().normalize("NFD");

  if (lower.includes("pelle") && lower.includes("nantes")) {
    return {
      text: "✅ **Serviloc (Nantes)** — Mini-pelle **450 €/j**, disponible rapidement. Réserver ?",
      matched: true,
    };
  }

  if (
    (lower.includes("nacelle") && lower.includes("paris")) ||
    (lower.includes("nacelle") && lower.includes("75"))
  ) {
    return {
      text: "✅ **ATM Levage Paris** — Nacelle 14 m, **280 €/j**, dispo 10–20/05. Réserver ?",
      matched: true,
    };
  }

  const map: Record<string, string> = {
    nacelle:
      "✅ **ATM Levage Paris** — Nacelle 14 m, **280 €/j**, dispo 10–20/05. Réserver ?",
    pelle:
      "✅ **BTP Distribution Meaux** — Pelle 20 t, 850 €/j (12–15/05). Contact ?",
    grue:
      "✅ **RENT'ALL Versailles** — Grue araignée, 450 €/j. Idéal chantiers.",
    paris:
      "📍 **Paris (75)** : nacelle ATM (280 €), pelle TP Pro (850 €).",
    nantes:
      "📍 **Nantes (44)** : mini-pelle Serviloc, **450 €/j**, dispo rapidement.",
  };

  for (const [key, value] of Object.entries(map)) {
    if (lower.includes(key)) {
      return { text: value, matched: true };
    }
  }

  return { text: MSG_DEFAUT, matched: false };
}

/**
 * Widget vitrine marketplace : bouton → panneau + focus, simulation BTP si mots-clés.
 *
 * Design DA premium :
 *  - bouton flottant : gradient orange + halo pulsé (off lorsqu'ouvert)
 *  - panneau : dégradé bleu nuit + bord conique brand
 *  - bulles user : gradient orange ; bulles bot : glassmorphism
 *  - chips de prompt rapide pour amorcer la conversation
 */
export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Salut ! Besoin d'une nacelle à Paris ? D'une pelle à Nantes ? Indiquez ville et matériel.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, open]);

  const sendChatWith = async (text: string) => {
    const userMessage = text.trim();
    if (!userMessage || isLoading) return;

    setInput("");
    setIsLoading(true);

    const next = [...messages, { role: "user" as const, content: userMessage }];
    setMessages(next);

    const sim = reponseSimulationLocale(userMessage);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message: userMessage,
          context: { surface: "marketplace_chatbot_ui" },
        }),
      });

      const data = (await res.json()) as Record<string, unknown>;

      if (res.ok && data.success === true) {
        const ok = data as unknown as ChatOk;
        setConversationId(ok.conversationId);
        try {
          localStorage.setItem(STORAGE_KEY, ok.conversationId);
        } catch {
          /* ignore */
        }
        const apiReply = String(ok.reply ?? "").trim();
        const reply =
          sim.matched ? sim.text : apiReply.length > 0 ? apiReply : sim.text;
        setMessages([...next, { role: "assistant", content: reply }]);
      } else {
        setMessages([...next, { role: "assistant", content: sim.text }]);
      }
    } catch {
      setMessages([...next, { role: "assistant", content: sim.text }]);
    } finally {
      setIsLoading(false);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendChatWith(input);
  };

  const showSuggestions =
    !isLoading &&
    messages.length === 1 &&
    messages[0]?.role === "assistant";

  return (
    <div
      className={cn(
        "fixed z-[100] flex flex-col items-end gap-3",
        "bottom-[max(1rem,env(safe-area-inset-bottom,0px))]",
        "right-[max(1rem,env(safe-area-inset-right,0px))]"
      )}
    >
      {open ? (
        <div
          className={cn(
            "brand-ring",
            "flex max-h-[min(72vh,30rem)] w-[min(calc(100vw-2rem),22rem)] flex-col overflow-hidden rounded-2xl",
            "shadow-[0_30px_60px_-20px_rgba(7,17,33,0.7)] sm:h-[28rem] sm:w-[22rem]"
          )}
          role="dialog"
          aria-label="Assistant LOC INTER TP"
        >
          {/* Bandeau header avec dégradé brand + ligne pulse */}
          <div className="brand-bg-gradient-warm relative flex items-center justify-between gap-2 px-4 py-3">
            <div
              aria-hidden
              className="brand-bg-shine pointer-events-none absolute inset-0 mix-blend-screen"
            />
            <div className="relative flex min-w-0 items-center gap-2.5">
              <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm">
                <Sparkles className="size-4 text-amber-200" aria-hidden />
                <span
                  aria-hidden
                  className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0a1f3a]"
                />
              </span>
              <div className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-sm font-extrabold uppercase tracking-[0.14em] text-white">
                  LOC INTER TP
                </span>
                <span className="truncate text-[10.5px] font-medium uppercase tracking-[0.18em] text-amber-200/95">
                  Assistant matériel BTP
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative size-10 shrink-0 rounded-xl text-white hover:bg-white/15"
              onClick={() => setOpen(false)}
              aria-label="Fermer le chat"
            >
              <X className="size-5" />
            </Button>
          </div>

          {/* Zone messages — fond bleu nuit avec halo radial subtle */}
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain p-4",
              "bg-[radial-gradient(ellipse_85%_55%_at_15%_0%,rgba(45,108,179,0.28),transparent_60%),linear-gradient(180deg,#0a1f3a,#070f1f)]"
            )}
          >
            {messages.map((msg, i) => (
              <div
                key={`${msg.role}-${i}`}
                className={cn(
                  "mb-3",
                  msg.role === "user" ? "text-right" : "text-left"
                )}
              >
                <div
                  className={cn(
                    "inline-block max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug shadow-md sm:max-w-[18rem]",
                    msg.role === "user"
                      ? "ml-auto bg-gradient-to-br from-amber-400 via-orange-500 to-orange-600 text-white shadow-orange-900/40"
                      : "border border-white/10 bg-white/[0.06] text-white backdrop-blur-sm"
                  )}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}

            {showSuggestions ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PROMPTS_RAPIDES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendChatWith(p)}
                    className={cn(
                      "rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5",
                      "text-xs font-semibold text-amber-100 transition",
                      "hover:-translate-y-px hover:border-amber-300/60 hover:bg-amber-300/20"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            ) : null}

            <div ref={messagesEndRef} />
            {isLoading ? (
              <div className="mb-3 mt-2 text-left">
                <div className="inline-block rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-sm">
                  <div className="flex gap-1">
                    <div className="size-2 animate-bounce rounded-full bg-amber-300" />
                    <div
                      className="size-2 animate-bounce rounded-full bg-amber-300"
                      style={{ animationDelay: "0.12s" }}
                    />
                    <div
                      className="size-2 animate-bounce rounded-full bg-amber-300"
                      style={{ animationDelay: "0.24s" }}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className={cn(
              "border-t border-white/10 bg-[#070f1f] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            )}
          >
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nacelle Paris ? Pelle Nantes ?"
                className={cn(
                  "min-h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5",
                  "text-base text-white placeholder:text-white/40",
                  "focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-300/50",
                  "transition-shadow"
                )}
                autoComplete="off"
                disabled={isLoading}
                enterKeyHint="send"
                aria-label="Message"
              />
              <button
                type="submit"
                disabled={isLoading || input.trim().length === 0}
                className={cn(
                  "brand-cta-gradient flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl",
                  "text-white transition-transform active:scale-95",
                  "disabled:opacity-40 disabled:cursor-not-allowed",
                  "sm:size-12 sm:min-h-12 sm:min-w-12"
                )}
                aria-label="Envoyer"
              >
                <Send className="size-5" aria-hidden />
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <Button
        type="button"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "brand-cta-gradient brand-glow-cta",
          !open && "brand-pulse-ring",
          "size-14 min-h-14 min-w-14 rounded-full text-white",
          "ring-2 ring-white/30 ring-offset-2 ring-offset-transparent",
          "touch-manipulation transition-transform hover:scale-105 active:scale-95"
        )}
        aria-expanded={open}
        aria-label={open ? "Fermer le chat" : "Ouvrir le chat LOC INTER TP"}
      >
        <MessageCircle className="size-7" />
      </Button>
    </div>
  );
}
