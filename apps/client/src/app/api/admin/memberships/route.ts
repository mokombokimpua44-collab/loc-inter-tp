import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlatformAdmin } from "@/lib/auth/platform-access";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Mise à jour d’adhésion (rôle) — admin plateforme uniquement ; sync legacy côté DB. */
export async function PATCH(request: Request) {
  const allowed = await isPlatformAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  let body: { membershipId?: string; roleSlug?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const { membershipId, roleSlug } = body;
  if (!membershipId || !roleSlug) {
    return NextResponse.json(
      { error: "membershipId et roleSlug sont requis." },
      { status: 400 }
    );
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Configuration serveur." }, { status: 503 });
  }

  const { data: role, error: re } = await admin
    .from("roles")
    .select("id")
    .eq("slug", roleSlug)
    .maybeSingle();

  if (re || !role?.id) {
    return NextResponse.json({ error: "Rôle inconnu." }, { status: 400 });
  }

  const { error } = await admin
    .from("memberships")
    .update({ role_id: role.id, updated_at: new Date().toISOString() })
    .eq("id", membershipId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Audit (server-side, service role) — ne jamais dépendre de checks client uniquement.
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await admin.from("audit_logs").insert({
      user_id: user?.id ?? null,
      action: "admin_membership_role_updated",
      entity: "membership",
      entity_id: membershipId,
      metadata: { role_slug: roleSlug },
    });
  } catch {
    // Audit best-effort: ne pas bloquer la mutation.
  }

  return NextResponse.json({ ok: true });
}
