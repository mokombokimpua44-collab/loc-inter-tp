import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Accès lecture audit auth / inscriptions : admin global ou rôle tenant owner/admin. */
export async function canReadAuthAudit(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") return true;

  const { data: row } = await supabase
    .from("tenant_memberships")
    .select("app_role_slug")
    .eq("user_id", user.id)
    .in("app_role_slug", ["owner", "admin"])
    .limit(1)
    .maybeSingle();

  return Boolean(row);
}
