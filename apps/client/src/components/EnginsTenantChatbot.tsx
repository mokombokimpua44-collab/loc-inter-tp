"use client";

import {
  type FormEvent,
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/browser";
import { getDefaultTenantIdSync } from "@/lib/tenant/resolve";

type EnginRow = {
  id: string;
  ville: string;
  type: string;
  prix_jour: number | string;
  tel: string | null;
  status: string;
  tenant_id: string | null;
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

/**
 * Chatbot démo : engins filtrés par `tenant_id` + écoute Realtime.
 * Remplace le snippet Base44 (`@/lib/supabase`, `getTenantId` fictif, `useRef` dans le JSX).
 */
export default function EnginsTenantChatbot() {
  const tenantId = getDefaultTenantIdSync();

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [engins, setEngins] = useState<EnginRow[]>([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchTenantEngins = useCallback(async () => {
    const { data, error } = await supabase
      .from("engins")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[engins tenant]", error.message);
      return;
    }
    setEngins((data as EnginRow[]) ?? []);
  }, [tenantId]);

  useEffect(() => {
    startTransition(() => {
      void fetchTenantEngins();
    });

    const channel = supabase
      .channel(`engins-tenant-${tenantId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "engins",
          filter: `tenant_id=eq.${tenantId}`,
        },
        () => {
          void fetchTenantEngins();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchTenantEngins, tenantId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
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
        .eq("tenant_id", tenantId)
        .or(`ville.ilike.${pattern},type.ilike.${pattern}`);

      if (error) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: `Erreur : ${error.message}`,
          },
        ]);
        return;
      }

      const rows = (data ?? []) as EnginRow[];
      const content =
        rows.length > 0
          ? rows
              .map(
                (e) =>
                  `${e.type} — ${e.ville} — ${formatEuroDay(e.prix_jour)}${e.tel ? ` — ${e.tel}` : ""}`
              )
              .join("\n")
          : "Aucun engin pour cette recherche sur ce tenant. Vérifiez les lignes (tenant_id) ou le catalogue admin.";

      setMessages((m) => [...m, { role: "assistant", content }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50 p-6 shadow-xl dark:from-blue-950/40 dark:to-indigo-950/40">
      <div className="mb-8 text-center">
        <h2 className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-3xl font-black text-transparent dark:from-indigo-400 dark:via-purple-400 dark:to-pink-400">
          LOC INTER TP
        </h2>
        <p className="mt-2 font-semibold text-indigo-600 dark:text-indigo-300">
          Engins (tenant courant)
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Temps réel : {engins.length} ligne(s) avec ce tenant_id
        </p>
      </div>

      <div className="mb-6 max-h-80 overflow-auto rounded-2xl bg-white/80 p-4 shadow-inner backdrop-blur-sm dark:bg-black/40">
        {messages.map((msg, i) => (
          <div
            key={`${msg.role}-${i}`}
            className={cn(
              "mb-3 flex",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl p-4 shadow-lg",
                msg.role === "user"
                  ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
                  : "border border-indigo-200 bg-white/60 dark:border-indigo-800 dark:bg-white/10"
              )}
            >
              <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans">
                {msg.content}
              </pre>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-3 rounded-2xl border border-indigo-200 bg-white/60 p-3 backdrop-blur-sm dark:border-indigo-800 dark:bg-black/30"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nacelle Paris, pelle Nantes…"
          disabled={loading}
          className="flex-1 rounded-xl border border-gray-200 bg-white px-5 py-4 text-lg placeholder-gray-500 focus:border-transparent focus:outline-none focus:ring-4 focus:ring-indigo-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Recherche engins"
        />
        <Button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-14 w-14 shrink-0 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 p-0 text-xl shadow-lg hover:from-indigo-600 hover:to-purple-700"
        >
          ➤
        </Button>
      </form>
    </div>
  );
}
