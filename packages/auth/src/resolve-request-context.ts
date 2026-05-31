import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResolvedRequestContext, TenantMembershipInfo } from "./request-context.types";

type PermRow = { tenant_id: string; permission_code: string };

type MembershipRow = {
  tenant_id: string;
  roles: { slug: string } | { slug: string }[] | null;
  tenants: { id: string; slug: string } | { id: string; slug: string }[] | null;
};

function unwrapOne<T extends { id?: string; slug?: string }>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

/**
 * Résout l’utilisateur courant, ses tenants, rôles et permissions effectives (RPC Postgres).
 * À appeler depuis les Server Components / Route Handlers après création du client Supabase session.
 */
export async function resolveRequestContext(
  supabase: SupabaseClient
): Promise<ResolvedRequestContext | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: permRows, error: permErr }, { data: memRows, error: memErr }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("role, email, full_name, default_tenant_id")
        .eq("id", user.id)
        .maybeSingle(),
      supabase.rpc("effective_permissions_for_user", { p_uid: user.id }),
      supabase
        .from("memberships")
        .select(
          "tenant_id, roles ( slug ), tenants ( id, slug )"
        )
        .eq("user_id", user.id),
    ]);

  if (memErr) {
    console.warn("[resolveRequestContext] memberships", memErr.message);
  }
  if (permErr) {
    console.warn("[resolveRequestContext] effective_permissions_for_user", permErr.message);
  }

  const permissionsByTenant = new Map<string, Set<string>>();
  for (const row of (permRows ?? []) as PermRow[]) {
    if (!row.tenant_id || !row.permission_code) continue;
    const set = permissionsByTenant.get(row.tenant_id) ?? new Set<string>();
    set.add(row.permission_code);
    permissionsByTenant.set(row.tenant_id, set);
  }

  const memberships: TenantMembershipInfo[] = [];
  for (const raw of (memRows ?? []) as MembershipRow[]) {
    const roleObj = unwrapOne(
      raw.roles as { slug: string } | { slug: string }[] | null
    );
    const tenantObj = unwrapOne(
      raw.tenants as { id: string; slug: string } | { id: string; slug: string }[] | null
    );
    if (!tenantObj?.id || !roleObj?.slug) continue;
    memberships.push({
      publicTenantId: tenantObj.id,
      tenantSlug: tenantObj.slug,
      roleSlug: roleObj.slug,
    });
  }

  return {
    supabaseUserId: user.id,
    email: profile?.email ?? user.email ?? null,
    fullName: profile?.full_name ?? null,
    profileRole: profile?.role ?? null,
    isPlatformAdmin: profile?.role === "admin",
    defaultTenantId: profile?.default_tenant_id ?? null,
    memberships,
    permissionsByTenant,
  };
}

export function hasTenantPermission(
  ctx: ResolvedRequestContext,
  publicTenantId: string,
  permissionCode: string
): boolean {
  if (ctx.isPlatformAdmin) return true;
  return ctx.permissionsByTenant.get(publicTenantId)?.has(permissionCode) ?? false;
}

export function getMembershipForTenant(
  ctx: ResolvedRequestContext,
  publicTenantId: string
): TenantMembershipInfo | undefined {
  return ctx.memberships.find((m) => m.publicTenantId === publicTenantId);
}
