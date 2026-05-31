import { NextResponse } from "next/server";
import { loadQuoteByShareToken } from "@/lib/quotes/load-public";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const t = url.searchParams.get("t");
  const row = await loadQuoteByShareToken(id, t);
  if (!row) {
    return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
  }
  const { quote, tenantName } = row;
  return NextResponse.json({
    id: quote.id,
    reference: quote.reference,
    title: quote.title,
    client_name: quote.client_name,
    status: quote.status,
    amount_ttc_cents: quote.amount_ttc_cents,
    ai_payload: quote.ai_payload,
    tenantName,
    created_at: quote.created_at,
  });
}
