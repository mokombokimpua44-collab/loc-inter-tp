import { tryGetPrisma } from "@locintertp/db";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTenant } from "@/lib/tenant/resolve";

export type PublicChatResolution = {
  prismaTenantId: string;
  slug: string;
  /** Ligne clients (CRM) si l’utilisateur est connecté et une fiche existe */
  prismaClientId: string | null;
  supabaseUserId: string | null;
  supabaseEmail: string | null;
};

/**
 * Résout le tenant Prisma côté serveur uniquement (slug / external_id).
 * Optionnellement relie un client CRM par email Supabase — jamais de tenantId au body client.
 */
export async function resolvePublicChatContext(): Promise<PublicChatResolution | null> {
  const prisma = tryGetPrisma();
  if (!prisma) return null;

  try {
    const supTenant = await getCurrentTenant();
    const tenant = await prisma.tenant.findFirst({
      where: {
        OR: [{ externalId: supTenant.id }, { slug: supTenant.slug }],
      },
      select: { id: true, slug: true },
    });
    if (!tenant) return null;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let prismaClientId: string | null = null;
    if (user?.email) {
      const client = await prisma.client.findFirst({
        where: { tenantId: tenant.id, email: user.email },
        select: { id: true },
      });
      prismaClientId = client?.id ?? null;
    }

    return {
      prismaTenantId: tenant.id,
      slug: tenant.slug,
      prismaClientId,
      supabaseUserId: user?.id ?? null,
      supabaseEmail: user?.email ?? null,
    };
  } catch {
    /* Connexion DB invalide, Prisma down, etc. → fallback public/chat en mode démo (dev). */
    return null;
  }
}
