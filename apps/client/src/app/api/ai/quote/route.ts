import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getApprovalThresholdTtcCents } from "@/lib/business/approval-threshold";
import { hasSupabase } from "@/lib/env";
import { buildVendeeContextForTenant } from "@/lib/vendee/build-context";
import { VENDEE_DELIVERY_EUR_PER_KM } from "@/lib/vendee/constants";
import { getSiteUrl } from "@/lib/site-url";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { randomBytes } from "crypto";

export const runtime = "nodejs";

const AiQuoteSchema = z.object({
  title: z.string(),
  client_name: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  days: z.number().min(1).max(365),
  lines: z.array(
    z.object({
      label: z.string(),
      qty: z.number(),
      unit_ttc_cents: z.number(),
    })
  ),
  delivery_km: z.number().optional().nullable(),
  delivery_ttc_cents: z.number(),
  total_ttc_cents: z.number(),
  notes: z.string().optional().nullable(),
});

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const code = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = code ? code[1] : trimmed;
  return JSON.parse(raw);
}

export async function POST(req: Request) {
  if (!hasSupabase()) {
    return NextResponse.json(
      { error: "Supabase requis pour enregistrer le devis." },
      { status: 400 }
    );
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY manquant." },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (prompt.length < 3) {
    return NextResponse.json({ error: "Prompt trop court." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const tenant = await getCurrentTenant();
  const context = await buildVendeeContextForTenant(tenant.id);

  const anthropic = new Anthropic({ apiKey: key });
  const model =
    process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-20241022";

  const sys = `Tu représentes **LOCINTER.TP**, loueur professionnel en France (Vendée et alentours).
Ton rôle : **conseiller et vendre** avec un ton rassurant, clair et persuasif — comme un commercial expert, pas un simple chatbot.
- Mets en avant la **disponibilité**, les **prix transparents**, la **livraison** et les **conditions** (durée, km).
- Compare la demande au **catalogue / contexte** ci-dessous ; si un article manque, **propose des alternatives** équivalentes dans les lignes ou les notes.
- Suggère dans les **notes** du JSON des **ventes additionnelles** pertinentes (accessoires, options livraison, prolongation) sans être agressif.
- Respecte des prix **cohérents avec le marché** ; ne casse pas les marges avec des remises excessives.
- Réponds **UNIQUEMENT** par un JSON valide (pas de texte hors JSON) avec cette structure exacte :
{
  "title": "string court",
  "client_name": "string ou null",
  "city": "ville ou null",
  "days": nombre entier de jours de location,
  "lines": [ { "label": "...", "qty": number, "unit_ttc_cents": number } ],
  "delivery_km": number ou null,
  "delivery_ttc_cents": number (livraison TTC, 0 si retrait agence),
  "total_ttc_cents": number,
  "notes": "string ou null"
}
Les montants sont en **centimes TTC**. TVA 20 % incluse dans les prix indicatifs.
Livraison indicative : ~${VENDEE_DELIVERY_EUR_PER_KM} €/km TTC depuis le hub La Roche-sur-Yon si livraison.
Contexte métier (catalogue / tarifs / villes) :
${context}`;

  let text = "";
  try {
    const msg = await anthropic.messages.create({
      model,
      max_tokens: 2048,
      system: sys,
      messages: [{ role: "user", content: prompt }],
    });
    const block = msg.content.find((b) => b.type === "text");
    text = block && block.type === "text" ? block.text : "";
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Erreur appel modèle IA." },
      { status: 502 }
    );
  }

  let parsed: z.infer<typeof AiQuoteSchema>;
  try {
    const raw = extractJson(text);
    parsed = AiQuoteSchema.parse(raw);
  } catch (e) {
    console.error("Parse IA", e, text);
    return NextResponse.json(
      { error: "Réponse IA invalide. Reformulez le prompt." },
      { status: 422 }
    );
  }

  const tenantId = tenant.id;
  const threshold = getApprovalThresholdTtcCents();
  const needsApproval = parsed.total_ttc_cents >= threshold;

  const shareToken = randomBytes(24).toString("hex");
  const ref = `VEN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const { data: quote, error } = await supabase
    .from("quotes")
    .insert({
      tenant_id: tenantId,
      reference: ref,
      title: parsed.title,
      client_name: parsed.client_name ?? null,
      status: needsApproval ? "draft" : "draft",
      amount_ttc_cents: parsed.total_ttc_cents,
      share_token: shareToken,
      metadata: {
        requires_admin_approval: needsApproval,
        approval_status: needsApproval ? "pending" : "auto",
        approval_threshold_ttc_cents: threshold,
      },
      ai_payload: {
        ...parsed,
        prompt,
        model,
      },
    })
    .select("id")
    .single();

  if (error || !quote) {
    console.error(error);
    return NextResponse.json(
      { error: error?.message ?? "Insertion devis impossible." },
      { status: 400 }
    );
  }

  const site = getSiteUrl();
  const publicUrl = `${site}/devis/${quote.id}?t=${encodeURIComponent(shareToken)}`;

  return NextResponse.json({
    quoteId: quote.id,
    reference: ref,
    shareToken,
    publicUrl,
    pdfUrl: `${site}/api/devis/${quote.id}/pdf?t=${encodeURIComponent(shareToken)}`,
    ai: parsed,
    requiresAdminApproval: needsApproval,
  });
}
