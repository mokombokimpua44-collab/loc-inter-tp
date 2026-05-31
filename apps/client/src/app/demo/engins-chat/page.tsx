import type { Metadata } from "next";
import EnginsTenantChatbot from "@/components/EnginsTenantChatbot";
import { hasSupabase } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Démo engins tenant — LOC INTER TP",
  description:
    "Table public.engins filtrée par tenant_id + Realtime. Pas le tutoriel Base44 brut : chemins et composants adaptés au monorepo.",
};

export default function DemoEnginsChatPage() {
  const configured = hasSupabase();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Démo Supabase — engins par tenant (Realtime)
        </h1>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            <strong>Schéma SQL</strong> : appliquer les migrations du dépôt (
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              supabase/migrations/…_engins_realtime_dev.sql
            </code>
            , puis colonne{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">tenant_id</code> si besoin — voir{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              …marketplace_engins_subscription.sql
            </code>
            ). Préférer{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">supabase db push</code> au copier-coller
            aveugle dans le Dashboard.
          </li>
          <li>
            <strong>Packages</strong> :{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">@supabase/supabase-js</code> et{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">@supabase/ssr</code> sont déjà dans{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">apps/client</code> — pas besoin de{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">npm i</code> sauf mise à jour voulue.
          </li>
          <li>
            <strong>Composant</strong> : utiliser{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              EnginsTenantChatbot.tsx
            </code>{" "}
            (adapté Next + tenant UUID), pas le collage Base44 avec{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">@/lib/supabase</code> /{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">@/utils/tenant</code>.{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">Base44Chatbot.tsx</code> du dépôt ={" "}
            <strong>catalogue</strong> via <code className="rounded bg-muted px-1 py-0.5 text-xs">/api/catalogue</code>
            , pas les engins temps réel.
          </li>
          <li>
            <strong>Page</strong> : cette route{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">/demo/engins-chat</code> montre déjà le bon
            composant.
          </li>
          <li>
            <strong>Dev</strong> : à la racine du monorepo,{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">npm run dev</code> →{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">http://localhost:3000/demo/engins-chat</code>.
          </li>
          <li>
            <strong>Test « nacelle »</strong> : les lignes{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">engins</code> doivent avoir{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              tenant_id = bbbb…bbbb (LOC INTER TP)
            </code>{" "}
            pour apparaître ici ; sinon liste vide ou incomplet.
          </li>
        </ol>
      </div>

      {!configured ? (
        <p className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          Ajoutez{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_URL
          </code>{" "}
          et{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          dans{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">apps/client/.env.local</code> (voir{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">.env.example</code>
          ), puis redémarrez le serveur.
        </p>
      ) : null}

      <EnginsTenantChatbot />
    </div>
  );
}
