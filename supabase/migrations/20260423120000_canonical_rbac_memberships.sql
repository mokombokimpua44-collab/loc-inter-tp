-- LOC INTER TP — RBAC canonique : roles, permissions, role_permissions, memberships
-- Idempotent ; tenant_memberships reste synchronisé (trigger) pour le catalogue existant
-- Prérequis : 20260420000002 (tenants, tenant_memberships), 20260422000000 (auth_events, handle_auth…)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) Tables canoniques
-- ---------------------------------------------------------------------------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  description text,
  scope text not null default 'tenant'
    check (scope in ('system', 'tenant', 'client', 'partner')),
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  primary key (role_id, permission_id)
);

create index if not exists role_permissions_perm_idx on public.role_permissions (permission_id);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id uuid not null references public.roles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists memberships_user_idx on public.memberships (user_id);
create index if not exists memberships_tenant_idx on public.memberships (tenant_id);

-- ---------------------------------------------------------------------------
-- 2) Colonnes audit (avant handle_auth qui les utilise)
-- ---------------------------------------------------------------------------
alter table public.audit_logs add column if not exists tenant_id uuid references public.tenants (id) on delete set null;
alter table public.audit_logs add column if not exists category text default 'app';

-- ---------------------------------------------------------------------------
-- 3) Seeds
-- ---------------------------------------------------------------------------
insert into public.roles (slug, label, description, scope, is_system) values
  ('owner', 'Propriétaire', 'Contrôle total tenant', 'tenant', true),
  ('admin', 'Administrateur', 'Gestion utilisateurs et opérations', 'tenant', true),
  ('staff', 'Équipe', 'Opérations quotidiennes', 'tenant', true),
  ('loueur', 'Loueur', 'Parc et disponibilités', 'tenant', true),
  ('client', 'Client', 'Catalogue et réservations', 'client', true),
  ('partner', 'Partenaire', 'Accès partenaire', 'partner', true)
on conflict (slug) do update set
  label = excluded.label,
  description = excluded.description,
  scope = excluded.scope;

insert into public.permissions (code, label, description) values
  ('tenant:read', 'Lire le tenant', 'Voir le tenant'),
  ('tenant:manage', 'Gérer le tenant', 'Paramètres tenant'),
  ('catalog:read', 'Catalogue lecture', 'Consulter le catalogue'),
  ('catalog:write', 'Catalogue écriture', 'Éditer les fiches'),
  ('quotes:read', 'Devis lecture', 'Voir les devis'),
  ('quotes:write', 'Devis écriture', 'Créer / modifier devis'),
  ('users:read', 'Utilisateurs lecture', 'Voir inscriptions et membres'),
  ('users:manage', 'Utilisateurs gestion', 'Rôles et adhésions'),
  ('auth:audit:read', 'Audit auth', 'Journaux connexion'),
  ('billing:read', 'Facturation', 'Voir factures'),
  ('reservations:own', 'Mes réservations', 'Ses réservations'),
  ('platform:admin', 'Admin plateforme', 'Console globale LOC INTER TP')
on conflict (code) do update set
  label = excluded.label,
  description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where (r.slug, p.code) in (
  ('owner', 'tenant:read'), ('owner', 'tenant:manage'), ('owner', 'catalog:read'), ('owner', 'catalog:write'),
  ('owner', 'quotes:read'), ('owner', 'quotes:write'), ('owner', 'users:read'), ('owner', 'users:manage'),
  ('owner', 'auth:audit:read'), ('owner', 'billing:read'), ('owner', 'platform:admin'),
  ('admin', 'tenant:read'), ('admin', 'catalog:read'), ('admin', 'catalog:write'),
  ('admin', 'quotes:read'), ('admin', 'quotes:write'), ('admin', 'users:read'), ('admin', 'users:manage'),
  ('admin', 'auth:audit:read'), ('admin', 'billing:read'),
  ('staff', 'tenant:read'), ('staff', 'catalog:read'), ('staff', 'quotes:read'), ('staff', 'quotes:write'),
  ('staff', 'users:read'), ('staff', 'auth:audit:read'),
  ('loueur', 'tenant:read'), ('loueur', 'catalog:read'), ('loueur', 'catalog:write'),
  ('client', 'catalog:read'), ('client', 'reservations:own'),
  ('partner', 'tenant:read'), ('partner', 'catalog:read'), ('partner', 'quotes:read')
)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 4) Rétro-remplissage memberships depuis tenant_memberships
-- ---------------------------------------------------------------------------
insert into public.memberships (tenant_id, user_id, role_id)
select
  tm.tenant_id,
  tm.user_id,
  coalesce(r.id, (select id from public.roles where slug = 'client' limit 1))
from public.tenant_memberships tm
left join public.roles r on r.slug = coalesce(nullif(tm.app_role_slug, ''), tm.role::text)
on conflict (tenant_id, user_id) do update set
  role_id = excluded.role_id,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- 5) Sync memberships → tenant_memberships (une seule définition)
-- ---------------------------------------------------------------------------
create or replace function public.sync_membership_to_legacy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rslug text;
  lr text;
begin
  if tg_op = 'DELETE' then
    delete from public.tenant_memberships
    where tenant_id = old.tenant_id and user_id = old.user_id;
    return old;
  end if;

  select slug into rslug from public.roles where id = new.role_id;
  rslug := coalesce(rslug, 'client');
  lr := case when rslug in ('owner', 'admin', 'staff', 'loueur', 'client') then rslug else 'client' end;

  insert into public.tenant_memberships (tenant_id, user_id, role, app_role_slug)
  values (new.tenant_id, new.user_id, lr, rslug)
  on conflict (tenant_id, user_id) do update set
    role = excluded.role,
    app_role_slug = excluded.app_role_slug;

  return new;
end;
$$;

drop trigger if exists tr_memberships_sync_legacy on public.memberships;
create trigger tr_memberships_sync_legacy
  after insert or update or delete on public.memberships
  for each row execute function public.sync_membership_to_legacy();

-- ---------------------------------------------------------------------------
-- 6) Audit sur changements d’adhésion (canonique)
-- ---------------------------------------------------------------------------
create or replace function public.log_membership_canonical_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  tid uuid := coalesce(new.tenant_id, old.tenant_id);
  meta jsonb;
  old_slug text;
  new_slug text;
begin
  if tg_op = 'UPDATE' then
    select slug into old_slug from public.roles where id = old.role_id;
    select slug into new_slug from public.roles where id = new.role_id;
    meta := jsonb_build_object(
      'op', 'update',
      'old_role_slug', old_slug,
      'new_role_slug', new_slug
    );
  elsif tg_op = 'DELETE' then
    select slug into old_slug from public.roles where id = old.role_id;
    meta := jsonb_build_object('op', 'delete', 'role_slug', old_slug);
  end if;

  insert into public.auth_events (user_id, tenant_id, event_type, metadata)
  values (uid, tid, 'membership_changed', meta);

  insert into public.audit_logs (user_id, tenant_id, action, entity, entity_id, metadata, category)
  values (
    uid,
    tid,
    'membership_' || lower(tg_op),
    'membership',
    coalesce(new.id, old.id),
    meta,
    'membership'
  );

  return coalesce(new, old);
end;
$$;

drop trigger if exists tr_memberships_audit on public.memberships;
create trigger tr_memberships_audit
  after update or delete on public.memberships
  for each row execute function public.log_membership_canonical_change();

-- ---------------------------------------------------------------------------
-- 7) Inscription : profil + membership client + événements (sans tenant_memberships direct)
-- ---------------------------------------------------------------------------
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  fn text;
  rid uuid;
begin
  fn := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, email, full_name, role, default_tenant_id)
  values (new.id, new.email, fn, 'client', tid)
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    default_tenant_id = coalesce(public.profiles.default_tenant_id, excluded.default_tenant_id);

  select id into rid from public.roles where slug = 'client' limit 1;

  insert into public.memberships (tenant_id, user_id, role_id)
  values (tid, new.id, rid)
  on conflict (tenant_id, user_id) do update set
    role_id = excluded.role_id,
    updated_at = now();

  insert into public.auth_events (user_id, tenant_id, event_type, metadata)
  values (
    new.id,
    tid,
    'sign_up',
    jsonb_build_object('source', 'auth.users', 'email', new.email)
  );

  insert into public.audit_logs (user_id, tenant_id, action, entity, entity_id, metadata, category)
  values (
    new.id,
    tid,
    'signup',
    'profile',
    new.id,
    jsonb_build_object('email', new.email),
    'auth'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_created();

-- ---------------------------------------------------------------------------
-- 8) Helpers (avant user_permission_codes qui les référence)
-- ---------------------------------------------------------------------------
create or replace function public.is_global_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.has_permission_for_tenant(check_uid uuid, tid uuid, perm_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    join public.role_permissions rp on rp.role_id = m.role_id
    join public.permissions p on p.id = rp.permission_id
    where m.user_id = check_uid
      and m.tenant_id = tid
      and p.code = perm_code
  );
$$;

create or replace function public.my_permission_codes()
returns table (code text)
language sql
stable
security definer
set search_path = public
as $$
  select distinct p.code::text
  from public.memberships m
  join public.role_permissions rp on rp.role_id = m.role_id
  join public.permissions p on p.id = rp.permission_id
  where m.user_id = auth.uid();
$$;

grant execute on function public.is_global_platform_admin() to authenticated, service_role;
grant execute on function public.has_permission_for_tenant(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.my_permission_codes() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9) RPC permissions : memberships + role_permissions
-- ---------------------------------------------------------------------------
create or replace function public.user_permission_codes(check_uid uuid)
returns table (permission_code text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if auth.uid() is distinct from check_uid and not public.is_global_platform_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select distinct p.code::text
  from public.memberships m
  join public.role_permissions rp on rp.role_id = m.role_id
  join public.permissions p on p.id = rp.permission_id
  where m.user_id = check_uid;
end;
$$;

grant execute on function public.user_permission_codes(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 10) RLS tables canoniques
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.memberships enable row level security;

drop policy if exists "roles_select_authenticated" on public.roles;
create policy "roles_select_authenticated" on public.roles
  for select to authenticated using (true);

drop policy if exists "permissions_select_authenticated" on public.permissions;
create policy "permissions_select_authenticated" on public.permissions
  for select to authenticated using (true);

drop policy if exists "role_permissions_select_authenticated" on public.role_permissions;
create policy "role_permissions_select_authenticated" on public.role_permissions
  for select to authenticated using (true);

drop policy if exists "memberships_select_own" on public.memberships;
create policy "memberships_select_own" on public.memberships
  for select using (user_id = auth.uid());

drop policy if exists "memberships_select_tenant_peers" on public.memberships;
create policy "memberships_select_tenant_peers" on public.memberships
  for select using (
    public.has_permission_for_tenant(auth.uid(), memberships.tenant_id, 'users:read')
    or public.is_global_platform_admin()
  );

drop policy if exists "memberships_write_admin" on public.memberships;
create policy "memberships_write_admin" on public.memberships
  for all using (
    public.has_permission_for_tenant(auth.uid(), memberships.tenant_id, 'users:manage')
    or public.is_global_platform_admin()
  )
  with check (
    public.has_permission_for_tenant(auth.uid(), memberships.tenant_id, 'users:manage')
    or public.is_global_platform_admin()
  );

-- ---------------------------------------------------------------------------
-- 11) auth_events : admins plateforme + auditeurs tenant
-- ---------------------------------------------------------------------------
drop policy if exists "auth_events_select_platform_admin" on public.auth_events;
create policy "auth_events_select_platform_admin" on public.auth_events
  for select using (public.is_global_platform_admin());

drop policy if exists "auth_events_select_tenant_auditor" on public.auth_events;
create policy "auth_events_select_tenant_auditor" on public.auth_events
  for select using (
    auth_events.tenant_id is not null
    and public.has_permission_for_tenant(auth.uid(), auth_events.tenant_id, 'auth:audit:read')
  );

-- ---------------------------------------------------------------------------
-- 12) audit_logs : étendre la lecture (garde audit_admin existante sur profils.role)
-- ---------------------------------------------------------------------------
drop policy if exists "audit_select_tenant_auditor" on public.audit_logs;
create policy "audit_select_tenant_auditor" on public.audit_logs
  for select using (
    tenant_id is not null
    and public.has_permission_for_tenant(auth.uid(), audit_logs.tenant_id, 'auth:audit:read')
  );

comment on table public.memberships is 'Adhésion canonique utilisateur / tenant / rôle';
comment on table public.roles is 'Rôles RBAC LOC INTER TP';
comment on table public.permissions is 'Permissions atomiques';

-- Évite le double journal « membership_changed » (canonique + legacy)
drop trigger if exists tr_membership_audit on public.tenant_memberships;
