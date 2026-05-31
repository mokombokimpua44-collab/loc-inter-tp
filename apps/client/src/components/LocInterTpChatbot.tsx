"use client";

import {
  type FormEvent,
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";

type EnginRow = {
  id: string | number;
  ville: string;
  type: string;
  prix_jour: number | string;
  tel: string | null;
  status: string;
};

type Msg = { role: "user" | "assistant"; content: string };

function formatEuroDay(v: number | string): string {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return String(v);
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function LocInterTpChatbot() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [engins, setEngins] = useState<EnginRow[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchEngins = useCallback(async () => {
    const { data, error } = await supabase
      .from("engins")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[engins]", error.message);
      return;
    }
    setEngins((data as EnginRow[]) ?? []);
  }, []);

  useEffect(() => {
    startTransition(() => {
      void fetchEngins();
    });
    const channel = supabase
      .channel("realtime-public-engins-loc-inter")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "engins" },
        () => {
          void fetchEngins();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchEngins]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    const raw = input.trim();
    if (!raw || loading) return;

    setInput("");
    setMessages((m) => [...m, { role: "user", content: raw }]);
    setLoading(true);

    try {
      const safe = raw.replace(/%/g, "").replace(/,/g, "").slice(0, 80);
      const pattern = `%${safe}%`;

      const { data, error } = await supabase
        .from("engins")
        .select("*")
        .or(`ville.ilike.${pattern},type.ilike.${pattern}`);

      if (error) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: `Erreur : ${error.message}` },
        ]);
        return;
      }

      const rows = (data ?? []) as EnginRow[];
      const response =
        rows.length > 0
          ? rows
              .map(
                (e) =>
                  `${e.type} · ${e.ville} · ${formatEuroDay(e.prix_jour)}/j — ${e.tel ?? "—"}`
              )
              .join("\n")
          : [
              "Aucun engin trouvé.",
              "Ajoutez des lignes dans la table public.engins (Dashboard Supabase) ou complétez la recherche.",
            ].join("\n");

      setMessages((m) => [...m, { role: "assistant", content: response }]);
    } finally {
      setLoading(false);
    }
  };

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50 p-6 shadow-xl dark:from-blue-950/40 dark:to-indigo-950/40">
      <div className="mb-8 text-center">
        <h2 className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-3xl font-black text-transparent">
          LOC INTER TP
        </h2>
        <p className="mt-2 font-semibold text-indigo-600 dark:text-indigo-300">
          Engins en direct
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Temps réel ({engins.length} ligne{engins.length !== 1 ? "s" : ""})
        </p>
      </div>

      <div className="mb-6 h-80 space-y-3 overflow-auto rounded-2xl border border-indigo-200/60 bg-white/80 p-4 shadow-inner backdrop-blur-sm dark:border-indigo-800/60 dark:bg-black/30">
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
                "max-w-[85%] rounded-2xl p-4 shadow-lg",
                msg.role === "user"
                  ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
                  : "border border-indigo-200 bg-white/60 dark:border-indigo-700 dark:bg-white/10"
              )}
            >
              <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                {msg.content}
              </pre>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-3 rounded-2xl border border-indigo-200 bg-white/60 p-3 backdrop-blur-sm dark:border-indigo-800 dark:bg-black/20"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nacelle, Paris…"
          disabled={loading}
          className="flex-1 rounded-xl border border-gray-200 bg-white px-5 py-4 text-lg placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-indigo-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Recherche engins"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg transition-all hover:scale-105 hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:hover:scale-100"
          aria-label="Rechercher"
        >
          ➤
        </button>
      </form>
    </div>
  );
}
