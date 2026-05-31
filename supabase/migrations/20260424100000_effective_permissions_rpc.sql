-- Permissions effectives par tenant pour un utilisateur (contexte requête)
-- Sécurité : l’appelant ne peut lister que soi-même (ou admin plateforme via RLS bypass sur la fonction).

create or replace function public.effective_permissions_for_user(p_uid uuid)
returns table (tenant_id uuid, permission_code text)
language sql
stable
security definer
set search_path = public
as $$
  select m.tenant_id, p.code::text
  from public.memberships m
  join public.role_permissions rp on rp.role_id = m.role_id
  join public.permissions p on p.id = rp.permission_id
  where m.user_id = p_uid
    and (
      p_uid = auth.uid()
      or public.is_global_platform_admin()
    );
$$;

grant execute on function public.effective_permissions_for_user(uuid) to authenticated, service_role;

comment on function public.effective_permissions_for_user(uuid) is
  'Liste (tenant, permission) pour construire le contexte serveur ; pas d’élévation hors session.';
