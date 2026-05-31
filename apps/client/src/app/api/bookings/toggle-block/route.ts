import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  toolId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { toolId, date } = parsed.data;

  const { data: tool, error: toolErr } = await supabase
    .from("tools")
    .select("id, tenant_id, owner_id")
    .eq("id", toolId)
    .maybeSingle();

  if (toolErr || !tool?.tenant_id) {
    return NextResponse.json({ error: "Matériel introuvable" }, { status: 404 });
  }

  const { data: membership } = await supabase
    .from("tenant_memberships")
    .select("role")
    .eq("tenant_id", tool.tenant_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const isOwner = tool.owner_id === user.id;
  const isStaffLoueur =
    membership?.role &&
    ["owner", "admin", "staff", "loueur"].includes(membership.role);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const isAdmin = profile?.role === "admin";

  if (!isOwner && !isStaffLoueur && !isAdmin) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { data: blockedRows } = await supabase
    .from("bookings")
    .select("id")
    .eq("tool_id", toolId)
    .eq("status", "blocked")
    .lte("start_date", date)
    .gte("end_date", date);

  const existing = blockedRows?.[0];
  if (existing) {
    const { error: delErr } = await supabase
      .from("bookings")
      .delete()
      .eq("id", existing.id);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, action: "removed" });
  }

  const { error: insErr } = await supabase.from("bookings").insert({
    tool_id: toolId,
    tenant_id: tool.tenant_id,
    start_date: date,
    end_date: date,
    status: "blocked",
  });

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, action: "added" });
}
