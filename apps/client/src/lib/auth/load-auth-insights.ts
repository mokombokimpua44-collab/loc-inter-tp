import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { canReadAuthAudit } from "@/lib/auth/guards";
import { isPlatformAdmin } from "@/lib/auth/platform-access";

export type AuthInsightRow = {
  id: string;
  user_id: string;
  tenant_id: string | null;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
  profileEmail: string | null;
  profileName: string | null;
  profileRole: string | null;
  profileCreatedAt: string | null;
  tenantSlug: string | null;
  tenantName: string | null;
  memberships: {
    user_id: string;
    tenant_id: string;
    role: string;
    app_role_slug: string | null;
  }[];
};

export async function loadAuthInsightsData(options?: {
  /** Réservé à l’admin plateforme (`profiles.role = admin`). */
  requirePlatformAdmin?: boolean;
}): Promise<
  | { ok: true; rows: AuthInsightRow[]; tenants: { id: string; slug: string; name: string }[] }
  | { ok: false; reason: "forbidden" | "config" | "error"; message?: string }
> {
  const allowed = options?.requirePlatformAdmin
    ? await isPlatformAdmin()
    : await canReadAuthAudit();
  if (!allowed) return { ok: false, reason: "forbidden" };

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "config" };
  }

  const { data: events, error: e1 } = await admin
    .from("auth_events")
    .select("id, user_id, tenant_id, event_type, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (e1) return { ok: false, reason: "error", message: e1.message };

  const list = events ?? [];
  const userIds = [...new Set(list.map((ev) => ev.user_id))];

  let profiles: {
    id: string;
    email: string | null;
    full_name: string | null;
    role: string | null;
    created_at: string;
    default_tenant_id: string | null;
  }[] = [];
  let memberships: {
    user_id: string;
    tenant_id: string;
    role: string;
    app_role_slug: string | null;
  }[] = [];

  if (userIds.length > 0) {
    const p = await admin
      .from("profiles")
      .select("id, email, full_name, role, created_at, default_tenant_id")
      .in("id", userIds);
    profiles = p.data ?? [];
    const m = await admin
      .from("tenant_memberships")
      .select("user_id, tenant_id, role, app_role_slug")
      .in("user_id", userIds);
    memberships = m.data ?? [];
  }

  const { data: tenants } = await admin.from("tenants").select("id, slug, name");
  const tenantById = new Map((tenants ?? []).map((t) => [t.id, t]));
  const profileById = new Map(profiles.map((p) => [p.id, p]));
  const membershipByUser = new Map<string, typeof memberships>();
  for (const m of memberships) {
    const arr = membershipByUser.get(m.user_id) ?? [];
    arr.push(m);
    membershipByUser.set(m.user_id, arr);
  }

  const rows: AuthInsightRow[] = list.map((ev) => {
    const prof = profileById.get(ev.user_id);
    const tenant = ev.tenant_id ? tenantById.get(ev.tenant_id) : null;
    const mems = membershipByUser.get(ev.user_id) ?? [];
    return {
      id: ev.id,
      user_id: ev.user_id,
      tenant_id: ev.tenant_id,
      event_type: ev.event_type,
      metadata: (ev.metadata ?? {}) as Record<string, unknown>,
      created_at: ev.created_at,
      profileEmail: prof?.email ?? null,
      profileName: prof?.full_name ?? null,
      profileRole: prof?.role ?? null,
      profileCreatedAt: prof?.created_at ?? null,
      tenantSlug: tenant?.slug ?? null,
      tenantName: tenant?.name ?? null,
      memberships: mems,
    };
  });

  return { ok: true, rows, tenants: tenants ?? [] };
}
