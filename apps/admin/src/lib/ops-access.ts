import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveRequestContext } from "@locintertp/auth";
import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";

const OPS_ROLE_SLUGS = new Set(["owner", "admin", "staff"]);

/**
 * Console opérations interne : admin plateforme (profiles.role) ou équipe sur le tenant LOC INTER TP.
 */
export async function canAccessOps(supabase: SupabaseClient): Promise<boolean> {
  const ctx = await resolveRequestContext(supabase);
  if (!ctx) return false;

  if (ctx.isPlatformAdmin) return true;

  const mem = ctx.memberships.find((m) => m.publicTenantId === LOC_INTER_TP_TENANT_ID);
  if (!mem) return false;

  return OPS_ROLE_SLUGS.has(mem.roleSlug);
}
