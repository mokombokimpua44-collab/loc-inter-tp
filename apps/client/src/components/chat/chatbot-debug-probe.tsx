"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";

type ChatbotDebugJson = {
  ok?: boolean;
  anthropicConfigured?: boolean;
  supabaseConfigured?: boolean;
  databaseConfigured?: boolean;
};

/**
 * En `development`, déclenche un GET /api/chatbot (onglet Network)
 * et affiche les logs console attendus pour valider la configuration.
 */
export function ChatbotDebugProbe() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/chatbot", { method: "GET", cache: "no-store" });
        const data = (await res.json()) as ChatbotDebugJson;
        if (cancelled) return;

        if (data.anthropicConfigured) {
          console.log("API Key OK");
        }
        if (data.supabaseConfigured) {
          console.log("Supabase connected");
        } else if (hasSupabase()) {
          try {
            await createClient().auth.getSession();
            console.log("Supabase connected");
          } catch {
            /* ignore */
          }
        }
      } catch (e) {
        console.error("[chatbot debug] GET /api/chatbot", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
