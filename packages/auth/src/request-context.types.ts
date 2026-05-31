/**
 * Contexte d’identité résolu côté serveur (session Supabase + RBAC public.*).
 * Chaque requête protégée doit s’appuyer sur ce contexte — jamais sur des rôles envoyés par le client.
 */
export type TenantMembershipInfo = {
  /** UUID public.tenants.id */
  publicTenantId: string;
  tenantSlug: string;
  /** Slug public.roles */
  roleSlug: string;
};

export type ResolvedRequestContext = {
  /** auth.users.id */
  supabaseUserId: string;
  email: string | null;
  fullName: string | null;
  /** profiles.role (client | loueur | admin) */
  profileRole: string | null;
  /** Accès console plateforme globale */
  isPlatformAdmin: boolean;
  defaultTenantId: string | null;
  memberships: TenantMembershipInfo[];
  /** tenant UUID → codes permission (public.permissions.code) */
  permissionsByTenant: Map<string, Set<string>>;
};
