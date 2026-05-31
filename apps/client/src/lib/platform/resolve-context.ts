import type { TenantContext } from "@locintertp/ai";
import type { Role } from "@locintertp/db";
import {
  getMembershipForTenant,
  membershipSlugToPlatformRole,
  resolveRequestContext,
} from "@locintertp/auth";
import { tryGetPrisma } from "@locintertp/db";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTenant } from "@/lib/tenant/resolve";

/**
 * Résout le tenant Prisma + rôle plateforme IA à partir de la session Supabase et du RBAC public.
 */
export async function resolvePlatformContext(): Promise<TenantContext | null> {
  const prisma = tryGetPrisma();
  if (!prisma) return null;

  const supabase = await createClient();
  const ctx = await resolveRequestContext(supabase);
  if (!ctx) return null;

  const supTenant = await getCurrentTenant();
  const mem = getMembershipForTenant(ctx, supTenant.id);
  if (!mem && !ctx.isPlatformAdmin) return null;

  const prismaTenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ externalId: supTenant.id }, { slug: supTenant.slug }],
    },
    select: { id: true },
  });
  if (!prismaTenant) return null;

  let role: Role;
  if (ctx.isPlatformAdmin) {
    role = "super_admin";
  } else if (mem) {
    role = membershipSlugToPlatformRole(mem.roleSlug);
  } else {
    return null;
  }

  const codes = ctx.permissionsByTenant.get(supTenant.id);
  const permissionCodes = codes?.size
    ? [...codes]
    : ctx.isPlatformAdmin
      ? ["platform:admin"]
      : [];

  return {
    tenantId: prismaTenant.id,
    publicTenantId: supTenant.id,
    userId: ctx.supabaseUserId,
    role,
    permissionCodes,
  };
}
