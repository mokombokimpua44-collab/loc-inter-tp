import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({
  eventType: z.enum([
    "sign_in",
    "sign_out",
    "password_recovery_requested",
    "password_changed",
    "session_logged",
    "oauth_callback",
  ]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Corps invalide." }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("default_tenant_id")
    .eq("id", user.id)
    .maybeSingle();

  const tenantId = profile?.default_tenant_id ?? null;
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() ?? null;
  const userAgent = req.headers.get("user-agent") ?? null;

  const { error } = await supabase.from("auth_events").insert({
    user_id: user.id,
    tenant_id: tenantId,
    event_type: parsed.data.eventType,
    metadata: {
      ...(parsed.data.metadata ?? {}),
      client: "admin_web",
    },
    ip: ip && ip.length < 80 ? ip : null,
    user_agent: userAgent && userAgent.length < 512 ? userAgent.slice(0, 512) : null,
  });

  if (error) {
    console.warn("[admin/auth/log-event]", error.message);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
