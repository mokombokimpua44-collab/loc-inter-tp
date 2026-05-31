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

type EnginRow = {
  id: string;
  ville: string;
  type: string;
  prix_jour: number | string;
  tel: string | null;
  status: string;
  created_at: string;
};

type Msg = { role: "user" | "assistant"; content: string };

export default function SupabaseBTPChatbot() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [engins, setEngins] = useState<EnginRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [inserting, setInserting] = useState(false);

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
    const channel = supabase
      .channel("realtime-public-engins")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "engins" },
        () => {
          void fetchEngins();
        }
      )
      .subscribe();

    startTransition(() => {
      void fetchEngins();
    });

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
    setMessages((prev) => [...prev, { role: "user", content: raw }]);
    setLoading(true);

    try {
      const safe = raw.replace(/%/g, "").replace(/,/g, "").slice(0, 80);
      const pattern = `%${safe}%`;

      const { data: results, error } = await supabase
        .from("engins")
        .select("*")
        .or(`ville.ilike.${pattern},type.ilike.${pattern}`);

      if (error) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Erreur Supabase : ${error.message}`,
          },
        ]);
        return;
      }

      const rows = (results ?? []) as EnginRow[];
      const response =
        rows.length > 0
          ? rows
              .map(
                (e) =>
                  `🟢 ${e.type} · ${e.ville} · ${formatEuro(e.prix_jour)}/j — ${e.tel ?? "—"} (${e.status})`
              )
              .join("\n")
          : [
              "Aucun engin trouvé pour cette recherche.",
              "Astuce : ajoutez une ligne dans **Table Editor** ou utilisez « + Nacelle Paris ».",
            ].join("\n");

      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
    } finally {
      setLoading(false);
    }
  };

  async function handleDemoInsert() {
    setInserting(true);
    try {
      const { error } = await supabase.from("engins").insert({
        ville: "Paris",
        type: "Nacelle",
        prix_jour: 280,
        tel: "01 23 45 67 89",
        status: "disponible",
      });
      if (error) {
        console.error(error.message);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Insertion impossible : ${error.message}`,
          },
        ]);
        return;
      }
      await fetchEngins();
    } finally {
      setInserting(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 shadow-xl">
      <div className="mb-6 grid grid-cols-2 gap-4">
        <div>
          <h3 className="mb-2 text-sm font-bold">
            Engins live ({engins.length})
          </h3>
          <div className="space-y-1 text-xs">
            {engins.slice(0, 3).map((engin) => (
              <div
                key={engin.id}
                className="rounded bg-green-500/10 p-2 text-green-900 dark:text-green-100"
              >
                {engin.type} · {engin.ville}
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold">Actions</h3>
          <Button
            type="button"
            size="sm"
            className="w-full text-xs"
            onClick={() => void handleDemoInsert()}
            disabled={inserting}
          >
            + Nacelle Paris (démo)
          </Button>
        </div>
      </div>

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
                "max-w-[90%] rounded-2xl p-3 text-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card shadow-sm"
              )}
            >
              <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paris, nacelle, pelle…"
          className="min-h-11 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          disabled={loading}
          aria-label="Recherche"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          🔍
        </Button>
      </form>
    </div>
  );
}

function formatEuro(v: number | string): string {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return String(v);
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}
