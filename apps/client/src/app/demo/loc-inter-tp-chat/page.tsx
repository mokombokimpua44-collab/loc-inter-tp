import type { Metadata } from "next";
import LocInterTpChatbot from "@/components/LocInterTpChatbot";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat engins — LOC INTER TP",
  description:
    "Recherche sur public.engins avec Supabase Realtime (table démo).",
};

export default function LocInterTpChatDemoPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="mb-6 text-center text-sm text-muted-foreground">
        Client :{" "}
        <code className="rounded bg-muted px-1 text-xs">@/lib/supabase/browser</code>{" "}
        — pas de clé en dur ; variables{" "}
        <code className="rounded bg-muted px-1 text-xs">
          NEXT_PUBLIC_SUPABASE_*
        </code>{" "}
        dans{" "}
        <code className="rounded bg-muted px-1 text-xs">apps/client/.env.local</code>
        .
      </p>
      <LocInterTpChatbot />
    </div>
  );
}
