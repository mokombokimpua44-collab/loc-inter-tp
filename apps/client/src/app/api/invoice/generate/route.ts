import { buildInvoicePdfBytes } from "@/lib/invoice-pdf";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  reservationId: z.string().uuid(),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { reservationId } = parsed.data;

  const { data: reservation } = await supabase
    .from("reservations")
    .select("*")
    .eq("id", reservationId)
    .maybeSingle();

  if (!reservation) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const [{ data: profile }, { data: tool }, { data: clientProfile }] =
    await Promise.all([
      supabase.from("profiles").select("email, full_name, role").eq("id", user.id).maybeSingle(),
      supabase.from("tools").select("title, owner_id").eq("id", reservation.tool_id).maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", reservation.client_id)
        .maybeSingle(),
    ]);

  const isAdmin = profile?.role === "admin";
  const isOwner = tool?.owner_id === user.id;
  const isClient = reservation.client_id === user.id;

  if (!isAdmin && !isOwner && !isClient) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const toolTitle = tool?.title ?? "Location";
  const clientName = clientProfile?.full_name ?? "Client";
  const clientEmail = clientProfile?.email ?? "";

  const tenantCtx = await getCurrentTenant();
  const issuerName =
    tenantCtx.branding.productName ?? tenantCtx.name;

  const pdf = await buildInvoicePdfBytes({
    invoiceNumber: reservationId.slice(0, 8).toUpperCase(),
    clientName,
    clientEmail,
    toolTitle,
    periodLabel: `${reservation.start_date} → ${reservation.end_date}`,
    amountTtcCents: reservation.amount_ttc_cents,
    issuedAt: new Date(),
    issuerName,
  });

  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="facture-${reservationId.slice(0, 8)}.pdf"`,
    },
  });
}
