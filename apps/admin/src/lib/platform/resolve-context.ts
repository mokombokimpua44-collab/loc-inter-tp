import type { TenantContext } from "@locintertp/ai";
import type { Role } from "@locintertp/db";
import {
  getMembershipForTenant,
  membershipSlugToPlatformRole,
  resolveRequestContext,
} from "@locintertp/auth";
import { tryGetPrisma } from "@locintertp/db";
import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";

/**
 * Console interne : tenant Prisma aligné sur LOC INTER TP + rôle issu du membership Supabase.
 */
export async function resolvePlatformContext(): Promise<TenantContext | null> {
  const prisma = tryGetPrisma();
  if (!prisma) return null;

  const supabase = await createClient();
  const ctx = await resolveRequestContext(supabase);
  if (!ctx) return null;

  const slug = process.env.NEXT_PUBLIC_TENANT_SLUG ?? "loc-inter-tp";
  const prismaTenant = await prisma.tenant.findUnique({
    where: { slug },
    select: { id: true, externalId: true },
  });
  if (!prismaTenant) return null;

  const publicTenantId = prismaTenant.externalId ?? LOC_INTER_TP_TENANT_ID;
  const mem = getMembershipForTenant(ctx, publicTenantId);
  if (!mem && !ctx.isPlatformAdmin) return null;

  let role: Role;
  if (ctx.isPlatformAdmin) {
    role = "super_admin";
  } else if (mem) {
    role = membershipSlugToPlatformRole(mem.roleSlug);
  } else {
    return null;
  }

  const codes = ctx.permissionsByTenant.get(publicTenantId);
  const permissionCodes = codes?.size
    ? [...codes]
    : ctx.isPlatformAdmin
      ? ["platform:admin"]
      : [];

  return {
    tenantId: prismaTenant.id,
    publicTenantId,
    userId: ctx.supabaseUserId,
    role,
    permissionCodes,
  };
}
