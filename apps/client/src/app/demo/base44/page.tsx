import type { Metadata } from "next";
import Base44Chatbot from "@/components/Base44Chatbot";

export const metadata: Metadata = {
  title: "Démo chat catalogue (tenant) — LOC INTER TP",
  description:
    "Recherche sur GET /api/catalogue — même tenant que NEXT_PUBLIC_TENANT_SLUG.",
};

export default function DemoBase44Page() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">
        Démo Base44 — catalogue par tenant
      </h1>
      <ol className="mb-8 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>
          Schéma SQL : appliquer les migrations Supabase du dépôt (dont{" "}
          <code className="rounded bg-muted px-1 text-xs">public.tools</code>,{" "}
          <code className="rounded bg-muted px-1 text-xs">public.tenants</code>
          ).
        </li>
        <li>
          Dépendances déjà présentes :{" "}
          <code className="rounded bg-muted px-1 text-xs">
            @supabase/supabase-js
          </code>
          ,{" "}
          <code className="rounded bg-muted px-1 text-xs">@supabase/ssr</code>.
        </li>
        <li>
          Ce composant appelle le catalogue côté serveur (pas de clé anon dans le
          chat) : résultats = tenant courant.
        </li>
        <li>
          Racine monorepo :{" "}
          <code className="rounded bg-muted px-1 text-xs">npm run dev</code> → cette
          URL.
        </li>
        <li>
          Test : saisir <strong>nacelle</strong> — fiches publiées correspondantes
          pour le tenant configuré.
        </li>
      </ol>
      <Base44Chatbot />
    </div>
  );
}
