"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Headset, MessageCircle, MessagesSquare, Send, ShoppingBag, Sparkles, X } from "lucide-react";
import { SafeToolImage } from "@/components/safe-tool-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatEUR } from "@/lib/constants";
import {
  buildCatalogueApiQuery,
  buildCatalogueBrowserPath,
  parseCatalogueCategoryParam,
} from "@/lib/catalogue/query";
import type { Tool } from "@/lib/database.types";
import { getPublicEnv } from "@/lib/env";
import { pickToolImageUrl } from "@/lib/media/tool-image";
import { defaultToolFallbackImage } from "@/lib/media/unsplash";
import { cn } from "@/lib/utils";
import {
  extractEquipment,
  mergeQualFromText,
  missingFields,
  qualLabel,
  rehydrateQualFromMessages,
  type QualState,
} from "@/lib/chat/qualification-heuristics";
import type { MockChatThreadCard } from "@/lib/btp/skeleton-contracts";
import {
  getContactEmailDisplay,
  VENDEE_PHONE_DISPLAY,
  VENDEE_PHONE_TEL,
} from "@/lib/vendee/contact-info";

/** Même clé que `public-chat.tsx` — continuité avec la page /chat */
const CONVERSATION_STORAGE_KEY = "locintertp_public_chat_conversation_id";
const WIDGET_MSG_KEY = "locintertp-chat-widget-msgs-v2";

type Msg = { role: "user" | "assistant"; content: string };

type PublicChatOk = {
  success: true;
  conversationId: string;
  reply: string;
  memory?: {
    read: { session: number; summaries: number; longTerm: number; policy: number };
    sessionWritten: boolean;
  };
};

function stripHandoff(text: string): { text: string; handoff: boolean } {
  const has = /\[\[HANDOFF\]\]/.test(text);
  const cleaned = text.replace(/\s*\[\[HANDOFF\]\]\s*/g, "").trim();
  return { text: cleaned, handoff: has };
}

type TelemetryEventType =
  | "chat_open"
  | "chat_message_sent"
  | "chat_handoff_click"
  | "chat_qualified"
  | "chat_demo_thread_pick";

function fireTelemetry(eventType: TelemetryEventType, data?: Record<string, unknown>) {
  try {
    // Fire-and-forget. No PII: keep payload minimal (counts, booleans, surface).
    void fetch("/api/telemetry/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType,
        conversationId: data?.conversationId,
        payload: { ...data, conversationId: undefined },
      }),
      keepalive: true,
    });
  } catch {
    /* ignore */
  }
}

const WELCOME: Msg = {
  role: "assistant",
  content:
    "Bonjour — je suis l’assistant **LOC INTER TP**. Décrivez votre besoin en une phrase (matériel, zone, dates ou durée, comment vous joindre) : je clarifie si besoin, puis je vous oriente vers le **catalogue** (réservation sur fiche) ou vers **Contact** pour joindre l’équipe / le loueur — parcours pensé pour aller vite.",
};

export function LocintertpChatbot() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const contactEmail = getContactEmailDisplay();

  const urlFilters = useMemo(
    () => ({
      q: searchParams.get("q")?.trim() || undefined,
      ville: searchParams.get("ville")?.trim() || undefined,
      start: searchParams.get("start") || undefined,
      end: searchParams.get("end") || undefined,
      category: parseCatalogueCategoryParam(searchParams.get("category")),
    }),
    [searchParams]
  );
  const { q: urlQ, ville: urlVille, start: urlStart, end: urlEnd, category: urlCategory } = urlFilters;
  const catalogueUrlFiltersPath = useMemo(
    () =>
      buildCatalogueBrowserPath({
        q: urlQ,
        category: urlCategory ?? "all",
        ville: urlVille,
        start: urlStart,
        end: urlEnd,
      }),
    [urlQ, urlVille, urlStart, urlEnd, urlCategory]
  );

  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [memoryHint, setMemoryHint] = useState<string | null>(null);
  const [qual, setQual] = useState<QualState>({
    equipment: null,
    city: null,
    dates: null,
    contact: null,
  });
  const [catalogHits, setCatalogHits] = useState<Tool[] | null>(null);
  const [demoThreads, setDemoThreads] = useState<MockChatThreadCard[]>([]);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const reduceMotion = useReducedMotion();
  const { supabaseUrl, cloudinaryCloud } = getPublicEnv();
  const imageFallback =
    cloudinaryCloud
      ? `https://res.cloudinary.com/${cloudinaryCloud}/image/upload/w_800,q_auto:best,f_auto/v1/placeholder`
      : defaultToolFallbackImage();
  const preferredTool =
    catalogHits?.find((t) => t.stock_status !== "unavailable") ?? catalogHits?.[0];
  const catalogueBrowseHref = useMemo(
    () =>
      buildCatalogueBrowserPath({
        q: qual.equipment ?? urlQ,
        category: urlCategory ?? "all",
        ville: urlVille,
        start: urlStart,
        end: urlEnd,
      }),
    [qual.equipment, urlQ, urlVille, urlStart, urlEnd, urlCategory]
  );
  const reserveHref = preferredTool
    ? `/outil/${preferredTool.slug}`
    : catalogueBrowseHref;

  const buildChatPrefillHref = useCallback(
    (msg: string) => {
      const sep = catalogueUrlFiltersPath.includes("?") ? "&" : "?";
      return `${catalogueUrlFiltersPath}${sep}chat=1&msg=${encodeURIComponent(msg)}`;
    },
    [catalogueUrlFiltersPath]
  );

  const fetchCatalogHits = useCallback(
    async (
      term: string,
      opts?: { villeOverride?: string | null }
    ): Promise<Tool[] | null> => {
      const spQ = searchParams.get("q")?.trim() || undefined;
      const spVille =
        (opts?.villeOverride?.trim() || searchParams.get("ville")?.trim()) || undefined;
      const spStart = searchParams.get("start") || undefined;
      const spEnd = searchParams.get("end") || undefined;
      const spCategory = parseCatalogueCategoryParam(searchParams.get("category"));

      const normalized = term.replace(/[\u2011\u2013\u2014\u2212]/g, "-").trim();
      const qMerged = normalized || spQ;
      if (!qMerged && !spCategory && !spVille && !spStart && !spEnd) {
        setCatalogHits(null);
        return null;
      }
      try {
        const qs = buildCatalogueApiQuery({
          offset: 0,
          limit: 6,
          q: qMerged || undefined,
          category: spCategory,
          ville: spVille,
          start: spStart,
          end: spEnd,
        });
        const res = await fetch(`/api/catalogue?${qs}`);
        if (!res.ok) throw new Error("catalogue");
        const data = (await res.json()) as { tools?: Tool[] };
        const tools =
          data.tools && data.tools.length > 0 ? (data.tools as Tool[]) : null;
        setCatalogHits(tools);
        return tools;
      } catch {
        setCatalogHits(null);
        return null;
      }
    },
    [searchParams]
  );

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const qualifiedOnceRef = useRef(false);
  const prefillOnceRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const id = localStorage.getItem(CONVERSATION_STORAGE_KEY);
        if (id) setConversationId(id);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = sessionStorage.getItem(WIDGET_MSG_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Msg[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            setQual(rehydrateQualFromMessages(parsed));
          }
        }
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(WIDGET_MSG_KEY, JSON.stringify(messages));
    } catch {
      /* ignore */
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    fireTelemetry("chat_open", { surface: "floating_widget" });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      if (cancelled) return;
      setThreadsLoading(true);
      void fetch("/api/agent/threads")
        .then((r) => r.json() as Promise<{ threads?: MockChatThreadCard[] }>)
        .then((data) => {
          if (cancelled) return;
          const list = Array.isArray(data.threads) ? data.threads.slice(0, 5) : [];
          setDemoThreads(list);
        })
        .catch(() => {
          if (!cancelled) setDemoThreads([]);
        })
        .finally(() => {
          if (!cancelled) setThreadsLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [open]);

  // Garde le mini-catalogue aligné sur les query params de l’URL
  // (barre de recherche / page catalogue) même sans qualification client.
  useEffect(() => {
    if (!urlQ && !urlVille && !urlCategory && !urlStart && !urlEnd) return;
    // `fetchCatalogHits` met à jour `catalogHits` (setState) : ce side-effect
    // est volontaire — c’est tout le but de l’effet.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCatalogHits("");
  }, [urlQ, urlVille, urlCategory, urlStart, urlEnd, fetchCatalogHits]);

  // Open + prefill from landing pages: ?chat=1&msg=...
  useEffect(() => {
    const shouldOpen = searchParams.get("chat") === "1";
    if (!shouldOpen) return;
    if (prefillOnceRef.current) return;
    const msg = searchParams.get("msg");
    prefillOnceRef.current = true;
    const t = window.setTimeout(() => {
      setOpen(true);
      if (msg && msg.trim().length > 0) {
        setInput(msg);
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [searchParams]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setHandoff(false);
    setMemoryHint(null);
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setLoading(true);
    const userConversationBlob = next
      .filter((m) => m.role === "user")
      .map((m) => m.content)
      .join("\n");
    const mergedText = mergeQualFromText(qual, userConversationBlob);
    const nextQual: QualState = {
      equipment:
        mergedText.equipment ?? (urlQ?.trim() ? extractEquipment(urlQ) : null),
      city: mergedText.city ?? (urlVille?.trim() || null),
      dates:
        mergedText.dates ??
        (urlStart?.trim() && urlEnd?.trim()
          ? `${urlStart} → ${urlEnd}`
          : urlStart?.trim() || urlEnd?.trim()
            ? [urlStart, urlEnd].filter(Boolean).join(" → ")
            : null),
      contact: mergedText.contact,
    };
    fireTelemetry("chat_message_sent", {
      surface: "floating_widget",
      chars: text.length,
      conversationId: conversationId ?? undefined,
      missing_fields: missingFields(nextQual),
    });

    try {
      // Lightweight qualification flow (2–4 turns max): collect missing info before calling API.
      setQual(nextQual);

      const missing = missingFields(nextQual);

      if (missing.length > 0) {
        setCatalogHits(null);
        const first = missing[0]!;
        const knownBits: string[] = [];
        if (nextQual.equipment) knownBits.push(`**${nextQual.equipment}**`);
        if (nextQual.city) knownBits.push(nextQual.city);
        if (nextQual.dates) knownBits.push(nextQual.dates);
        if (nextQual.contact) {
          knownBits.push(
            nextQual.contact === "either"
              ? "contact : au choix"
              : nextQual.contact === "phone"
                ? "contact : téléphone"
                : "contact : email"
          );
        }
        const prefix =
          knownBits.length > 0 ? `C’est bien noté (${knownBits.join(" · ")}). ` : "";

        const qText =
          first === "equipment"
            ? "Quel matériel cherchez-vous ? (ex. nacelle, mini‑pelle, benne…)"
            : first === "city"
              ? "Pour la livraison ou la prise en charge, quelle ville ou code postal précis ?"
              : first === "dates"
                ? "Quelles dates ou quelle durée souhaitez-vous ? (ex. du 12/06 au 20/06, ou « 1 semaine »)"
                : "Préférez‑vous un rappel par téléphone ou par email ?";

        setMessages([
          ...next,
          {
            role: "assistant",
            content: prefix + qText,
          },
        ]);
        setLoading(false);
        return;
      }

      if (!qualifiedOnceRef.current) {
        qualifiedOnceRef.current = true;
        fireTelemetry("chat_qualified", {
          surface: "floating_widget",
          conversationId: conversationId ?? undefined,
          method: "guided_flow",
        });
      }

      const structured =
        `Demande location (résumé):\n` +
        `- Matériel: ${nextQual.equipment}\n` +
        `- Ville/CP: ${nextQual.city}\n` +
        `- Dates/durée: ${nextQual.dates}\n` +
        `- Contact: ${nextQual.contact === "either" ? "téléphone ou email" : nextQual.contact}\n\n` +
        `Message client: ${text}`;
      const res = await fetch("/api/public/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message: structured,
          context: {
            surface: "floating_widget",
            pathname,
            catalogueFilters: {
              q: urlQ ?? undefined,
              ville: urlVille ?? undefined,
              category: urlCategory ?? undefined,
              start: urlStart ?? undefined,
              end: urlEnd ?? undefined,
            },
          },
        }),
      });

      const data = (await res.json()) as Record<string, unknown>;

      if (!res.ok || data.success !== true) {
        const err =
          typeof data.error === "string" ? data.error : `Erreur ${res.status}`;
        throw new Error(err);
      }

      const ok = data as unknown as PublicChatOk;
      setConversationId(ok.conversationId);
      try {
        localStorage.setItem(CONVERSATION_STORAGE_KEY, ok.conversationId);
      } catch {
        /* ignore */
      }

      const { text: cleaned, handoff: ho } = stripHandoff(ok.reply);
      setHandoff(ho);
      if (ok.memory) {
        const m = ok.memory;
        setMemoryHint(
          `${m.read.longTerm} mémoire longue · ${m.read.summaries} synthèses · ${m.read.session} session`
        );
      }

      if (!qualifiedOnceRef.current) {
        // Signal "qualified" if the user provided enough info in a single shot.
        // This is a lightweight heuristic; the dedicated qualification flow will refine it.
        const raw = text.toLowerCase();
        const hasDigits = /\d/.test(raw);
        const hasCityHint = /\b(ville|code postal|cp|vendée|nantes|la roche|yon|les sables)\b/i.test(
          text
        );
        const hasEquipmentHint = /\b(nacelle|mini-pelle|pelle|compacteur|benne|camion|chariot|grue)\b/i.test(
          text
        );
        const hasDatesHint = /\b(\d{1,2}[\/.-]\d{1,2}|demain|semaine|jours?|mois)\b/i.test(
          text
        );
        if ((hasCityHint || hasDigits) && hasEquipmentHint && hasDatesHint) {
          qualifiedOnceRef.current = true;
          fireTelemetry("chat_qualified", {
            surface: "floating_widget",
            conversationId: ok.conversationId,
            method: "heuristic_single_turn",
          });
        }
      }

      const villeForHit =
        nextQual.city && !nextQual.city.startsWith("CP")
          ? nextQual.city
          : urlVille;
      const hits = await fetchCatalogHits(nextQual.equipment ?? "", {
        villeOverride: villeForHit,
      });
      const browsePath = buildCatalogueBrowserPath({
        q: nextQual.equipment ?? urlQ,
        category: urlCategory ?? "all",
        ville: villeForHit ?? urlVille,
        start: urlStart,
        end: urlEnd,
      });
      const firstHit =
        hits?.find((t) => t.stock_status !== "unavailable") ?? hits?.[0] ?? null;
      const actionTail = [
        "",
        "—",
        `[Voir le catalogue filtré](${browsePath})`,
        `[Écrire à l'agence / au loueur (message)](/contact)`,
        firstHit
          ? `[Réserver ou demander une dispo sur une fiche](${`/outil/${firstHit.slug}`})`
          : `[Parcourir toutes les fiches](${browsePath})`,
      ].join("\n");

      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            (cleaned.trim().length > 0
              ? cleaned
              : "Je n’ai pas reçu de réponse complète. Reformulez ou utilisez les liens ci-dessous.") +
            actionTail,
        },
      ]);
    } catch (e) {
      const msg =
        e instanceof Error
          ? e.message
          : "Une erreur est survenue. Utilisez la page Contact ou rappelez-nous.";
      setMessages([
        ...next,
        {
          role: "assistant",
          content: `Je n’ai pas pu finaliser la réponse (${msg}). Vous pouvez consulter le [catalogue](/catalogue) ou nous écrire depuis la page [Contact](/contact).`,
        },
      ]);
    } finally {
      setLoading(false);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [
    conversationId,
    fetchCatalogHits,
    input,
    loading,
    messages,
    pathname,
    qual,
    urlCategory,
    urlEnd,
    urlQ,
    urlStart,
    urlVille,
  ]);

  /** Pas de double assistant sur la page dédiée */
  if (pathname === "/chat") {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col items-end gap-2">
        <AnimatePresence>
          {open ? (
            <motion.div
              key="chat-panel"
              id="locintertp-chatbot-panel"
              role="dialog"
              aria-label="Assistant LOC INTER TP"
              initial={
                reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 32,
              }}
              className={cn(
                "mx-auto flex max-h-[min(72vh,560px)] w-[min(100vw-2rem,24rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl ring-1 ring-foreground/10"
              )}
            >
            <div className="flex items-center justify-between gap-2 border-b bg-card px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground leading-tight">
                  LOC INTER TP
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground leading-tight">
                  Assistant location matériel — Vendée
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="shrink-0"
                onClick={() => setOpen(false)}
                aria-label="Fermer le chat"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 text-sm">
              <div className="mb-3 rounded-xl border bg-muted/30 px-3 py-2">
                <p className="text-[10px] font-medium text-muted-foreground">
                  Résumé (pour accélérer la réponse)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2 rounded-lg border bg-background/70 px-2 py-1">
                    <span className="text-muted-foreground">Matériel</span>
                    <span className="font-medium text-foreground">
                      {qual.equipment ?? "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg border bg-background/70 px-2 py-1">
                    <span className="text-muted-foreground">Ville</span>
                    <span className="font-medium text-foreground">{qual.city ?? "—"}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg border bg-background/70 px-2 py-1">
                    <span className="text-muted-foreground">Dates</span>
                    <span className="font-medium text-foreground">
                      {qual.dates ?? "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg border bg-background/70 px-2 py-1">
                    <span className="text-muted-foreground">Contact</span>
                    <span className="font-medium text-foreground">
                      {qual.contact === "either"
                        ? "téléphone/email"
                        : qual.contact === "phone"
                          ? "téléphone"
                          : qual.contact === "email"
                            ? "email"
                            : "—"}
                    </span>
                  </div>
                </div>
                {missingFields(qual).length > 0 ? (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    Manque :{" "}
                    <span className="font-medium">
                      {missingFields(qual).map(qualLabel).join(" · ")}
                    </span>
                  </p>
                ) : (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    Parfait — vous avez donné l’essentiel.
                  </p>
                )}
              </div>

              <div className="mb-3 rounded-xl border border-dashed border-primary/25 bg-muted/20 px-3 py-2.5">
                <p className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
                  <MessagesSquare className="size-3.5 shrink-0 text-primary" aria-hidden />
                  Exemples de conversations (démo)
                </p>
                {threadsLoading ? (
                  <div className="mt-2 space-y-2">
                    <Skeleton className="h-10 w-full rounded-lg" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                ) : (
                  <ul className="mt-2 flex max-w-full gap-2 overflow-x-auto pb-1">
                    {demoThreads.map((t) => (
                      <li key={t.id} className="w-[min(12rem,72vw)] shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setInput(t.preview);
                            fireTelemetry("chat_demo_thread_pick", {
                              surface: "floating_widget",
                              threadId: t.id,
                            });
                            window.requestAnimationFrame(() => inputRef.current?.focus());
                          }}
                          className="flex w-full flex-col rounded-xl border bg-card px-2.5 py-2 text-left text-[11px] transition hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="line-clamp-2 font-semibold leading-tight text-foreground">
                            {t.title}
                          </span>
                          <span className="mt-1 line-clamp-2 text-muted-foreground">{t.preview}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mb-3 flex flex-wrap gap-2">
                <Button asChild size="sm" variant="secondary">
                  <Link
                    href="/contact"
                    onClick={() =>
                      fireTelemetry("chat_handoff_click", {
                        surface: "floating_widget",
                        conversationId: conversationId ?? undefined,
                        channel: "write_message",
                      })
                    }
                  >
                    Écrire
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <a
                    href={VENDEE_PHONE_TEL}
                    onClick={() =>
                      fireTelemetry("chat_handoff_click", {
                        surface: "floating_widget",
                        conversationId: conversationId ?? undefined,
                        channel: "phone",
                      })
                    }
                  >
                    Appeler
                  </a>
                </Button>
                <Button asChild size="sm" variant="default">
                  <Link
                    href={reserveHref}
                    onClick={() =>
                      fireTelemetry("chat_handoff_click", {
                        surface: "floating_widget",
                        conversationId: conversationId ?? undefined,
                        channel: "reserve",
                        has_equipment: Boolean(qual.equipment),
                        direct_slug: preferredTool?.slug,
                      })
                    }
                  >
                    {preferredTool ? "Réserver cet équipement" : "Réserver"}
                  </Link>
                </Button>
              </div>

              {memoryHint ? (
                <p className="mb-3 text-[10px] text-muted-foreground border-b border-border/60 pb-2">
                  {memoryHint}
                </p>
              ) : null}
              <div className="space-y-3">
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    className={cn(
                      "flex",
                      m.role === "user" ? "justify-end" : "justify-start"
                    )}
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 34,
                      delay: reduceMotion ? 0 : Math.min(i * 0.02, 0.12),
                    }}
                  >
                    <div
                      className={cn(
                        "max-w-[92%] rounded-2xl p-3 text-sm leading-relaxed",
                        m.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border bg-card shadow-sm"
                      )}
                    >
                      <p className="whitespace-pre-wrap [&_a]:text-primary [&_a]:underline">
                        {m.role === "assistant" ? (
                          <AssistantBody text={m.content} />
                        ) : (
                          m.content
                        )}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {catalogHits && catalogHits.length > 0 ? (
                <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                    <Sparkles className="size-3.5 shrink-0" aria-hidden />
                    Passez à la réservation
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Fiche détaillée, dates et paiement sécurisé (acompte ou solde).
                  </p>
                  <ul className="mt-2 max-h-[9.5rem] space-y-2 overflow-y-auto pr-0.5">
                    {catalogHits.map((t, idx) => {
                      const thumb = pickToolImageUrl(t.images, imageFallback, {
                        supabasePublicUrl: supabaseUrl,
                      });
                      return (
                        <motion.li
                          key={t.id}
                          initial={
                            reduceMotion
                              ? false
                              : { opacity: 0, x: 10 }
                          }
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            delay: reduceMotion ? 0 : 0.06 + idx * 0.05,
                            type: "spring",
                            stiffness: 400,
                            damping: 28,
                          }}
                          className="flex gap-2 rounded-lg border bg-background/80 p-2"
                        >
                          <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                            <SafeToolImage
                              src={thumb}
                              fallback={imageFallback}
                              alt=""
                              width={48}
                              height={48}
                              className="size-12 object-cover"
                              sizes="48px"
                              quality={80}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium leading-tight line-clamp-2">
                              {t.title}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">
                              {formatEUR(t.price_per_day_cents)} / jour
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              <Button asChild size="sm" variant="cta" className="h-7 text-[10px] px-2">
                                <Link
                                  className="inline-flex items-center gap-1"
                                  href={`/outil/${t.slug}`}
                                  onClick={() =>
                                    fireTelemetry("chat_handoff_click", {
                                      surface: "floating_widget",
                                      conversationId: conversationId ?? undefined,
                                      channel: "outil_from_chat",
                                      slug: t.slug,
                                    })
                                  }
                                >
                                  <ShoppingBag className="size-3 shrink-0" aria-hidden />
                                  Réserver
                                </Link>
                              </Button>
                              <Button asChild size="sm" variant="ghost" className="h-7 text-[10px] px-2">
                                <Link
                                  href={buildChatPrefillHref(
                                    `Je veux louer « ${t.title} » — ville ${qual.city ?? "…"}, dates ${qual.dates ?? "…"}.`
                                  )}
                                >
                                  Chat sur cette fiche
                                </Link>
                              </Button>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                  <Button asChild size="sm" variant="outline" className="mt-2 h-8 w-full text-[11px]">
                    <Link
                      href={catalogueBrowseHref}
                      onClick={() =>
                        fireTelemetry("chat_handoff_click", {
                          surface: "floating_widget",
                          conversationId: conversationId ?? undefined,
                          channel: "catalogue_from_chat",
                        })
                      }
                    >
                      Voir tout le catalogue
                    </Link>
                  </Button>
                </div>
              ) : null}

              {loading && (
                <div
                  className="mt-3 space-y-2 rounded-xl bg-muted/60 px-3 py-2"
                  aria-live="polite"
                  aria-busy
                >
                  <span className="sr-only">Réponse en cours</span>
                  <Skeleton className="h-3 w-full max-w-[14rem] rounded" />
                  <Skeleton className="h-3 w-full max-w-[11rem] rounded" />
                </div>
              )}
              {handoff && !loading && (
                <div className="mt-3 rounded-xl border border-warning/35 bg-warning/10 px-3 py-2 text-foreground">
                  <p className="flex items-center gap-2 font-medium text-xs">
                    <Headset className="size-3.5 shrink-0" />
                    Un conseiller peut prendre le relais
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="default">
                      <a
                        href={VENDEE_PHONE_TEL}
                        onClick={() =>
                          fireTelemetry("chat_handoff_click", {
                            surface: "floating_widget",
                            conversationId: conversationId ?? undefined,
                            channel: "phone",
                          })
                        }
                      >
                        {VENDEE_PHONE_DISPLAY}
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={`mailto:${contactEmail}`}
                        onClick={() =>
                          fireTelemetry("chat_handoff_click", {
                            surface: "floating_widget",
                            conversationId: conversationId ?? undefined,
                            channel: "email",
                          })
                        }
                      >
                        Email
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link
                        href="/contact"
                        onClick={() =>
                          fireTelemetry("chat_handoff_click", {
                            surface: "floating_widget",
                            conversationId: conversationId ?? undefined,
                            channel: "contact_page",
                          })
                        }
                      >
                        Contact
                      </Link>
                    </Button>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="border-t p-3">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Votre demande (ex. nacelle 12m, La Roche-sur-Yon)…"
                  disabled={loading}
                  className="min-h-11 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
                  autoComplete="off"
                  enterKeyHint="send"
                  aria-label="Message"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void send();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="icon"
                  disabled={loading || !input.trim()}
                  aria-busy={loading}
                  onClick={() => void send()}
                  aria-label={loading ? "Envoi en cours" : "Envoyer"}
                  className="h-11 w-11"
                >
                  <Send className={cn("size-5", loading && "opacity-60")} />
                </Button>
              </div>
              <p className="mt-2 px-1 text-[10px] text-muted-foreground">
                Mémoire sécurisée par tenant — réponses indicatives, devis ferme sur
                demande.{" "}
                <Link href="/chat" className="underline underline-offset-2">
                  Vue plein écran
                </Link>
              </p>
            </div>
          </motion.div>
          ) : null}
        </AnimatePresence>

        <motion.div
          whileHover={reduceMotion ? undefined : { scale: 1.06 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
        >
          <Button
            type="button"
            size="lg"
            className="h-14 w-14 rounded-full shadow-lg"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="locintertp-chatbot-panel"
          >
            {open ? (
              <X className="size-6" />
            ) : (
              <MessageCircle className="size-6" />
            )}
            <span className="sr-only">
              {open ? "Fermer l’assistant" : "Ouvrir l’assistant LOC INTER TP"}
            </span>
          </Button>
        </motion.div>
      </div>
    </>
  );
}

/** Rendu léger markdown (liens / gras) pour les messages assistant */
function AssistantBody({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const bold = part.match(/^\*\*([^*]+)\*\*$/);
        if (bold) return <strong key={i}>{bold[1]}</strong>;
        const mdLink = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (mdLink) {
          const isAbs = /^https?:\/\//.test(mdLink[2] ?? "");
          return (
            <Link
              key={i}
              href={mdLink[2] ?? "#"}
              className="font-medium underline underline-offset-2"
              {...(isAbs ? { target: "_blank", rel: "noreferrer" } : {})}
            >
              {mdLink[1]}
            </Link>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
