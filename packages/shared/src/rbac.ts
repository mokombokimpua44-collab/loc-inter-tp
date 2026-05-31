import type { SupabaseClient } from "@supabase/supabase-js";
import type { PermissionKey } from "./constants";

/**
 * Returns true if the user has an explicit grant or is tenant owner/admin/staff (membership).
 */
export async function userHasPermission(params: {
  supabase: SupabaseClient;
  userId: string;
  tenantId: string;
  permission: PermissionKey;
}): Promise<boolean> {
  const { data: grant } = await params.supabase
    .from("rbac_grants")
    .select("permission_key")
    .eq("user_id", params.userId)
    .eq("tenant_id", params.tenantId)
    .eq("permission_key", params.permission)
    .maybeSingle();

  if (grant) return true;

  const { data: membership } = await params.supabase
    .from("tenant_memberships")
    .select("role")
    .eq("user_id", params.userId)
    .eq("tenant_id", params.tenantId)
    .maybeSingle();

  if (
    membership?.role &&
    ["owner", "admin", "staff"].includes(membership.role)
  ) {
    return true;
  }

  const { data: profile } = await params.supabase
    .from("profiles")
    .select("role")
    .eq("id", params.userId)
    .maybeSingle();

  return profile?.role === "admin";
}
