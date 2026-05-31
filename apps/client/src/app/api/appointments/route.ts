import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import { getCurrentTenant } from "@/lib/tenant/resolve";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!hasSupabase()) {
    return NextResponse.json({ error: "Supabase requis." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const client_name = String(body.client_name ?? "").trim();
  const client_phone = String(body.client_phone ?? "").trim();
  const city = body.city ? String(body.city) : null;
  const notes = body.notes ? String(body.notes) : null;
  const starts_at = String(body.starts_at ?? "");
  const ends_at = String(body.ends_at ?? "");

  if (!client_name || !client_phone || !starts_at || !ends_at) {
    return NextResponse.json({ error: "Champs requis manquants." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const { id: tenantId } = await getCurrentTenant();

  let twilioSid: string | null = null;
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (sid && token && from) {
    try {
      const twilio = (await import("twilio")).default;
      const client = twilio(sid, token);
      const msg = await client.messages.create({
        from,
        to: client_phone,
        body: `RDV BTP Vendée confirmé : ${client_name} — ${starts_at.slice(0, 16)} → ${ends_at.slice(0, 16)}`,
      });
      twilioSid = msg.sid;
    } catch (e) {
      console.error("Twilio RDV", e);
    }
  }

  const { data, error } = await supabase
    .from("appointments")
    .insert({
      tenant_id: tenantId,
      user_id: user.id,
      client_name,
      client_phone,
      city,
      notes,
      starts_at,
      ends_at,
      twilio_sid: twilioSid,
    })
    .select("id")
    .single();

  if (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ id: data.id, sms: Boolean(twilioSid) });
}

export async function GET() {
  if (!hasSupabase()) {
    return NextResponse.json({ appointments: [] });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("user_id", user.id)
    .order("starts_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ appointments: data ?? [] });
}
