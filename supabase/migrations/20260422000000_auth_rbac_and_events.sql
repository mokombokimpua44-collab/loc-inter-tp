-- LOC INTER TP — RBAC (app_roles / permissions), auth event stream, profile sync
-- Idempotent where possible; extends public.tenant_memberships & public.profiles

-- ---------------------------------------------------------------------------
-- Rôles applicatifs (catalogue métier, distinct du champ legacy profiles.role)
-- ---------------------------------------------------------------------------
create table if not exists public.app_roles (
  slug text primary key,
  label text not null,
  description text,
  scope text not null default 'tenant'
    check (scope in ('system', 'tenant', 'client', 'partner')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_permissions (
  code text primary key,
  label text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.app_role_permissions (
  role_slug text not null references public.app_roles (slug) on delete cascade,
  permission_code text not null references public.app_permissions (code) on delete cascade,
  primary key (role_slug, permission_code)
);

insert into public.app_roles (slug, label, description, scope) values
  ('owner', 'Propriétaire', 'Contrôle total sur le tenant', 'tenant'),
  ('admin', 'Administrateur', 'Gestion opérations et utilisateurs', 'tenant'),
  ('staff', 'Équipe', 'Opérations quotidiennes', 'tenant'),
  ('loueur', 'Loueur', 'Gestion parc et disponibilités', 'tenant'),
  ('client', 'Client', 'Accès catalogue et réservations', 'client'),
  ('partner', 'Partenaire', 'Accès partenaire limité', 'partner')
on conflict (slug) do update set
  label = excluded.label,
  description = excluded.description,
  scope = excluded.scope;

insert into public.app_permissions (code, label, description) values
  ('tenant:read', 'Lire le tenant', 'Voir infos tenant'),
  ('tenant:manage', 'Gérer le tenant', 'Modifier paramètres tenant'),
  ('catalog:read', 'Catalogue', 'Consulter catalogue'),
  ('catalog:write', 'Éditer catalogue', 'Créer / modifier fiches'),
  ('quotes:read', 'Devis', 'Voir devis'),
  ('quotes:write', 'Devis — écriture', 'Créer / modifier devis'),
  ('users:read', 'Utilisateurs', 'Voir membres et inscriptions'),
  ('users:manage', 'Utilisateurs — gestion', 'Inviter / rôles'),
  ('auth:audit:read', 'Audit authentification', 'Voir journaux connexion / inscriptions'),
  ('billing:read', 'Facturation', 'Voir factures'),
  ('reservations:own', 'Mes réservations', 'Ses propres réservations')
on conflict (code) do update set
  label = excluded.label,
  description = excluded.description;

-- Matrice minimale (ajustable)
insert into public.app_role_permissions (role_slug, permission_code) values
  ('owner', 'tenant:read'), ('owner', 'tenant:manage'), ('owner', 'catalog:read'), ('owner', 'catalog:write'),
  ('owner', 'quotes:read'), ('owner', 'quotes:write'), ('owner', 'users:read'), ('owner', 'users:manage'),
  ('owner', 'auth:audit:read'), ('owner', 'billing:read'),
  ('admin', 'tenant:read'), ('admin', 'catalog:read'), ('admin', 'catalog:write'),
  ('admin', 'quotes:read'), ('admin', 'quotes:write'), ('admin', 'users:read'), ('admin', 'users:manage'),
  ('admin', 'auth:audit:read'), ('admin', 'billing:read'),
  ('staff', 'tenant:read'), ('staff', 'catalog:read'), ('staff', 'quotes:read'), ('staff', 'quotes:write'),
  ('staff', 'users:read'), ('staff', 'auth:audit:read'),
  ('loueur', 'tenant:read'), ('loueur', 'catalog:read'), ('loueur', 'catalog:write'),
  ('client', 'catalog:read'), ('client', 'reservations:own'),
  ('partner', 'tenant:read'), ('partner', 'catalog:read'), ('partner', 'quotes:read')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Liaison memberships → app_roles
-- ---------------------------------------------------------------------------
alter table public.tenant_memberships
  add column if not exists app_role_slug text references public.app_roles (slug);

update public.tenant_memberships
set app_role_slug = role::text
where app_role_slug is null;

update public.tenant_memberships
set app_role_slug = 'client'
where app_role_slug is null or app_role_slug not in (select slug from public.app_roles);

alter table public.tenant_memberships
  alter column app_role_slug set default 'client';

alter table public.tenant_memberships
  alter column app_role_slug set not null;

-- ---------------------------------------------------------------------------
-- Journal d’événements d’authentification & adhésion (pas de secrets)
-- ---------------------------------------------------------------------------
create table if not exists public.auth_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tenant_id uuid references public.tenants (id) on delete set null,
  event_type text not null
    check (event_type in (
      'sign_up',
      'sign_in',
      'sign_out',
      'password_recovery_requested',
      'password_changed',
      'email_verified',
      'token_refreshed',
      'oauth_callback',
      'membership_changed',
      'session_logged'
    )),
  metadata jsonb not null default '{}',
  ip inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists auth_events_user_idx on public.auth_events (user_id, created_at desc);
create index if not exists auth_events_tenant_idx on public.auth_events (tenant_id, created_at desc);
create index if not exists auth_events_type_idx on public.auth_events (event_type, created_at desc);

alter table public.auth_events enable row level security;

drop policy if exists "auth_events_select_own" on public.auth_events;
create policy "auth_events_select_own" on public.auth_events
  for select using (user_id = auth.uid());

drop policy if exists "auth_events_insert_own" on public.auth_events;
create policy "auth_events_insert_own" on public.auth_events
  for insert with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Profils : colonnes sûres (sync email depuis auth — trigger)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists email_verified_at timestamptz,
  add column if not exists last_sign_in_at timestamptz;

-- ---------------------------------------------------------------------------
-- Fonctions & triggers
-- ---------------------------------------------------------------------------
create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set
    email = new.email,
    email_verified_at = case when new.email_confirmed_at is not null then new.email_confirmed_at else email_verified_at end,
    last_sign_in_at = new.last_sign_in_at
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update on auth.users
  for each row
  execute function public.sync_profile_from_auth();

create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  fn text;
begin
  fn := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, email, full_name, role, default_tenant_id)
  values (new.id, new.email, fn, 'client', tid)
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    default_tenant_id = coalesce(public.profiles.default_tenant_id, excluded.default_tenant_id);

  insert into public.tenant_memberships (tenant_id, user_id, role, app_role_slug)
  values (tid, new.id, 'client', 'client')
  on conflict (tenant_id, user_id) do update set
    role = excluded.role,
    app_role_slug = coalesce(excluded.app_role_slug, public.tenant_memberships.app_role_slug);

  insert into public.auth_events (user_id, tenant_id, event_type, metadata)
  values (
    new.id,
    tid,
    'sign_up',
    jsonb_build_object(
      'source', 'auth.users',
      'email', new.email
    )
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_auth_user_created();

create or replace function public.log_tenant_membership_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  tid uuid := coalesce(new.tenant_id, old.tenant_id);
  meta jsonb;
begin
  if tg_op = 'INSERT' then
    meta := jsonb_build_object(
      'op', 'insert',
      'role', new.role,
      'app_role_slug', new.app_role_slug
    );
  else
    meta := jsonb_build_object(
      'op', 'update',
      'old_role', to_jsonb(old.role),
      'new_role', to_jsonb(new.role),
      'old_app_role', old.app_role_slug,
      'new_app_role', new.app_role_slug
    );
  end if;

  insert into public.auth_events (user_id, tenant_id, event_type, metadata)
  values (uid, tid, 'membership_changed', meta);

  return coalesce(new, old);
end;
$$;

drop trigger if exists tr_membership_audit on public.tenant_memberships;
-- Uniquement les changements (création couverte par sign_up dans handle_auth_user_created)
create trigger tr_membership_audit
  after update on public.tenant_memberships
  for each row
  execute function public.log_tenant_membership_change();

-- Lecture agrégée des permissions pour un utilisateur (service / RPC)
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
  if auth.uid() is distinct from check_uid and not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ) then
    raise exception 'forbidden';
  end if;

  return query
  select distinct arp.permission_code::text
  from public.tenant_memberships tm
  join public.app_role_permissions arp on arp.role_slug = tm.app_role_slug
  where tm.user_id = check_uid;
end;
$$;

grant execute on function public.user_permission_codes(uuid) to authenticated, service_role;

comment on table public.auth_events is 'Événements auth (sans secrets) — audit conformité';
comment on table public.app_roles is 'Rôles métier LOC INTER TP (RBAC)';
comment on table public.app_permissions is 'Permissions fines pour contrôle d’accès';
