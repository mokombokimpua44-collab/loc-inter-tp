import { randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export type DevisFromOfferResult = {
  quoteId: string;
  shareToken: string;
  publicUrl: string;
  pdfUrl: string;
};

/**
 * Insère une ligne `public.quotes` (même pipeline que `/devis/[id]` + PDF).
 * Nécessite `SUPABASE_SERVICE_ROLE_KEY` pour les cas inter-tenant.
 */
export async function tryCreatePublicDevisFromOffer(opts: {
  tenantId: string;
  title: string;
  amountTtcCents: number;
  durationDays: number;
  threadId: string;
  offerId: string;
  siteUrl: string;
}): Promise<DevisFromOfferResult | null> {
  try {
    const admin = createAdminClient();
    const shareToken = randomBytes(24).toString("hex");
    const ref = `PRO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const ai_payload = {
      title: opts.title,
      days: opts.durationDays,
      lines: [
        {
          label: "Offre messagerie professionnelle (TTC)",
          qty: 1,
          unit_ttc_cents: opts.amountTtcCents,
        },
      ],
      delivery_ttc_cents: 0,
      total_ttc_cents: opts.amountTtcCents,
      notes: `Document généré suite à une offre acceptée sur la messagerie pro (fil ${opts.threadId}, offre ${opts.offerId}).`,
      source: "pro_messaging",
      thread_id: opts.threadId,
      offer_id: opts.offerId,
    };
    const { data, error } = await admin
      .from("quotes")
      .insert({
        tenant_id: opts.tenantId,
        reference: ref,
        title: opts.title,
        client_name: null,
        status: "draft",
        amount_ttc_cents: opts.amountTtcCents,
        share_token: shareToken,
        metadata: { source: "pro_messaging", thread_id: opts.threadId, offer_id: opts.offerId },
        ai_payload,
      })
      .select("id")
      .single();

    if (error || !data?.id) {
      // eslint-disable-next-line no-console -- diagnostic serveur
      console.error("tryCreatePublicDevisFromOffer", error);
      return null;
    }

    const base = opts.siteUrl.replace(/\/$/, "");
    const publicUrl = `${base}/devis/${data.id}?t=${encodeURIComponent(shareToken)}`;
    const pdfUrl = `${base}/api/devis/${data.id}/pdf?t=${encodeURIComponent(shareToken)}`;
    return { quoteId: data.id, shareToken, publicUrl, pdfUrl };
  } catch {
    return null;
  }
}
