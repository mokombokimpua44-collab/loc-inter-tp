import { NextResponse } from "next/server";
import { buildQuotePdfBytes } from "@/lib/quote-pdf";
import { loadQuoteByShareToken } from "@/lib/quotes/load-public";

export const runtime = "nodejs";

type AiLine = { label?: string; qty?: number; unit_ttc_cents?: number };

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
  const ai = quote.ai_payload as Record<string, unknown> | undefined;
  const linesRaw = (ai?.lines as AiLine[] | undefined) ?? [];
  const lines = linesRaw.map((l) => {
    const qty = Number(l.qty ?? 1);
    const unit = Math.round(Number(l.unit_ttc_cents ?? 0));
    const total = Math.round(qty * unit);
    return {
      label: String(l.label ?? "Ligne"),
      qty,
      unitTtcCents: unit,
      totalTtcCents: total,
    };
  });

  const delivery = Math.round(Number(ai?.delivery_ttc_cents ?? 0));

  const pdf = await buildQuotePdfBytes({
    reference: quote.reference,
    title: quote.title ?? String(ai?.title ?? "Devis"),
    clientName: quote.client_name,
    lines:
      lines.length > 0
        ? lines
        : [
            {
              label: "Estimation globale",
              qty: 1,
              unitTtcCents: quote.amount_ttc_cents ?? 0,
              totalTtcCents: quote.amount_ttc_cents ?? 0,
            },
          ],
    deliveryTtcCents: delivery,
    totalTtcCents: quote.amount_ttc_cents ?? 0,
    notes: typeof ai?.notes === "string" ? ai.notes : undefined,
    issuerName: tenantName,
    issuedAt: new Date(quote.created_at ?? Date.now()),
  });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="devis-${quote.reference}.pdf"`,
    },
  });
}
