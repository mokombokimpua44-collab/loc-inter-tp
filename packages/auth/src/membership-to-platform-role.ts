import type { Role } from "@locintertp/db";

/**
 * Pont entre les slugs RBAC public.roles (Supabase) et l’enum Role ai_platform (matrice IA / mémoire).
 */
export function membershipSlugToPlatformRole(slug: string): Role {
  switch (slug) {
    case "owner":
      return "super_admin";
    case "admin":
      return "internal_admin";
    case "staff":
    case "loueur":
      return "operator";
    case "partner":
      return "partner_user";
    case "client":
    default:
      return "client_user";
  }
}
