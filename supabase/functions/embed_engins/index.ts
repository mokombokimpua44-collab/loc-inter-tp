/**
 * LOC INTER TP — Edge Function : calcule embeddings des engins (pgvector).
 *
 * Déploiement :
 *   supabase functions deploy embed_engins --no-verify-jwt
 *
 * Variables requises :
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - OPENAI_API_KEY
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import OpenAI from "npm:openai@5";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type Body = {
  limit?: number;
};

function vectorLiteral(embedding: number[]): string {
  return `[${embedding.map((x) => (Number.isFinite(x) ? x : 0)).join(",")}]`;
}

function enginToEmbedText(e: Record<string, unknown>): string {
  const parts = [
    e.type,
    e.categorie,
    e.ville,
    e.prix_jour != null ? `${e.prix_jour} €/jour` : null,
    e.tel,
  ]
    .filter(Boolean)
    .map((x) => String(x));
  return parts.join(" | ");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const openaiKey = Deno.env.get("OPENAI_API_KEY") ?? "";

  if (!supabaseUrl || !serviceKey) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
  if (!openaiKey) {
    return new Response(
      JSON.stringify({ ok: false, error: "OPENAI_API_KEY manquant." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Méthode non autorisée." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let body: Body = {};
  try {
    body = (await req.json()) as Body;
  } catch {
    body = {};
  }

  const limit = Math.min(Math.max(body.limit ?? 20, 1), 200);
  const supabase = createClient(supabaseUrl, serviceKey);
  const openai = new OpenAI({ apiKey: openaiKey });

  // 1) claim jobs (pending -> processing)
  const { data: jobs, error: jobsErr } = await supabase
    .from("embedding_jobs")
    .select("id, engin_id, attempts")
    .eq("status", "pending")
    .order("requested_at", { ascending: true })
    .limit(limit);

  if (jobsErr) {
    return new Response(JSON.stringify({ ok: false, error: jobsErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const list = (jobs ?? []) as Array<{ id: string; engin_id: string; attempts: number }>;
  let processed = 0;
  let errors = 0;

  for (const j of list) {
    // mark processing
    await supabase
      .from("embedding_jobs")
      .update({ status: "processing", attempts: (j.attempts ?? 0) + 1 })
      .eq("id", j.id);

    try {
      const { data: engin, error: enginErr } = await supabase
        .from("engins")
        .select("id, type, ville, prix_jour, tel, categorie, gps, latitude, longitude")
        .eq("id", j.engin_id)
        .maybeSingle();

      if (enginErr || !engin) {
        throw new Error(enginErr?.message ?? "Engin introuvable.");
      }

      const input = enginToEmbedText(engin as Record<string, unknown>);
      const emb = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input,
      });
      const vec = emb.data?.[0]?.embedding ?? null;
      if (!vec || !Array.isArray(vec) || vec.length !== 1536) {
        throw new Error("Embedding invalide.");
      }

      // upsert engins_embeddings
      const meta = {
        type: engin.type,
        ville: engin.ville,
        prix_jour: engin.prix_jour,
        tel: engin.tel,
        categorie: (engin as Record<string, unknown>).categorie ?? null,
      };

      const { error: upErr } = await supabase.from("engins_embeddings").upsert(
        {
          id: engin.id,
          embedding: vectorLiteral(vec),
          metadata: meta,
        },
        { onConflict: "id" }
      );

      if (upErr) throw new Error(upErr.message);

      await supabase
        .from("embedding_jobs")
        .update({ status: "done", processed_at: new Date().toISOString(), last_error: null })
        .eq("id", j.id);

      processed += 1;
    } catch (e) {
      errors += 1;
      await supabase
        .from("embedding_jobs")
        .update({
          status: "error",
          last_error: e instanceof Error ? e.message : "Erreur inconnue.",
          processed_at: new Date().toISOString(),
        })
        .eq("id", j.id);
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      claimed: list.length,
      processed,
      errors,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});

