import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { isPlatformAdmin } from "@/lib/auth/platform-access";

export type PlatformTenantRow = {
  id: string;
  slug: string;
  name: string;
  allow_public_catalog: boolean;
  created_at: string;
};

export type PlatformMembershipRow = {
  id: string;
  tenant_id: string;
  user_id: string;
  role_id: string;
  created_at: string;
  tenant_slug: string | null;
  tenant_name: string | null;
  role_slug: string | null;
  user_email: string | null;
};

export async function loadPlatformTenants(): Promise<
  | { ok: true; rows: PlatformTenantRow[] }
  | { ok: false; reason: "forbidden" | "config" | "error"; message?: string }
> {
  const allowed = await isPlatformAdmin();
  if (!allowed) return { ok: false, reason: "forbidden" };

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "config" };
  }

  const { data, error } = await admin
    .from("tenants")
    .select("id, slug, name, allow_public_catalog, created_at")
    .order("created_at", { ascending: true });

  if (error) return { ok: false, reason: "error", message: error.message };
  return { ok: true, rows: data ?? [] };
}

export async function loadPlatformMemberships(): Promise<
  | { ok: true; rows: PlatformMembershipRow[] }
  | { ok: false; reason: "forbidden" | "config" | "error"; message?: string }
> {
  const allowed = await isPlatformAdmin();
  if (!allowed) return { ok: false, reason: "forbidden" };

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "config" };
  }

  const { data: memberships, error: e1 } = await admin
    .from("memberships")
    .select("id, tenant_id, user_id, role_id, created_at")
    .order("created_at", { ascending: false })
    .limit(300);

  if (e1) return { ok: false, reason: "error", message: e1.message };

  const rows = memberships ?? [];
  const tenantIds = [...new Set(rows.map((r) => r.tenant_id))];
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const roleIds = [...new Set(rows.map((r) => r.role_id))];

  const [tenantsRes, profilesRes, rolesRes] = await Promise.all([
    tenantIds.length
      ? admin.from("tenants").select("id, slug, name").in("id", tenantIds)
      : Promise.resolve({ data: [] as { id: string; slug: string; name: string }[] }),
    userIds.length
      ? admin.from("profiles").select("id, email").in("id", userIds)
      : Promise.resolve({ data: [] as { id: string; email: string | null }[] }),
    roleIds.length
      ? admin.from("roles").select("id, slug").in("id", roleIds)
      : Promise.resolve({ data: [] as { id: string; slug: string }[] }),
  ] as const);

  const tenantById = new Map((tenantsRes.data ?? []).map((t) => [t.id, t]));
  const profileById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const roleById = new Map((rolesRes.data ?? []).map((r) => [r.id, r]));

  const enriched: PlatformMembershipRow[] = rows.map((m) => {
    const t = tenantById.get(m.tenant_id);
    const p = profileById.get(m.user_id);
    const role = roleById.get(m.role_id);
    return {
      id: m.id,
      tenant_id: m.tenant_id,
      user_id: m.user_id,
      role_id: m.role_id,
      created_at: m.created_at,
      tenant_slug: t?.slug ?? null,
      tenant_name: t?.name ?? null,
      role_slug: role?.slug ?? null,
      user_email: p?.email ?? null,
    };
  });

  return { ok: true, rows: enriched };
}
