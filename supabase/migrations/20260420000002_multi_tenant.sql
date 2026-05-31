-- BTP Agent Pro — multi-tenant (tenant_id + RLS)
-- Prérequis : migrations 20260420000000 et 20260420000001

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tenants & appartenances
-- ---------------------------------------------------------------------------
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  branding jsonb not null default '{}',
  allow_public_catalog boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tenant_memberships (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'staff'
    check (role in ('owner', 'admin', 'staff', 'loueur', 'client')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create index if not exists tenant_memberships_user_idx on public.tenant_memberships (user_id);

-- Devis (MVP)
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  reference text not null,
  client_name text,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired')),
  amount_ttc_cents integer default 0,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (tenant_id, reference)
);

create index if not exists quotes_tenant_idx on public.quotes (tenant_id);

-- ---------------------------------------------------------------------------
-- Colonnes tenant_id
-- ---------------------------------------------------------------------------
alter table public.agencies add column if not exists tenant_id uuid references public.tenants (id);
alter table public.tools add column if not exists tenant_id uuid references public.tenants (id);
alter table public.reservations add column if not exists tenant_id uuid references public.tenants (id);
alter table public.audit_logs add column if not exists tenant_id uuid references public.tenants (id);
alter table public.profiles add column if not exists default_tenant_id uuid references public.tenants (id);

insert into public.tenants (id, slug, name, branding, allow_public_catalog)
values
(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'btp-agent-pro',
  'BTP Agent Pro',
  '{"productName":"BTP Agent Pro","tagline":"Location et gestion chantier","primary":"#0D9488","foreground":"#115E59","logoUrl":"/brand/logo-btp-agent-pro.svg"}',
  false
),
(
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'loc-inter-tp',
  'LOC INTER TP',
  '{"productName":"LOC INTER TP","tagline":"Location BTP en Vendée — dispo et tarifs clairs","primary":"#1E3A8A","foreground":"#0C1929","city":"La Roche-sur-Yon","region":"Pays de la Loire","logoUrl":"/brand/logo-locintertp-direct.svg"}',
  true
)
on conflict (slug) do update set
  name = excluded.name,
  branding = excluded.branding,
  allow_public_catalog = excluded.allow_public_catalog;

update public.agencies set tenant_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' where tenant_id is null;
update public.tools set tenant_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' where tenant_id is null;
update public.reservations set tenant_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' where tenant_id is null;

alter table public.tools drop constraint if exists tools_slug_key;
drop index if exists tools_slug_key;
create unique index if not exists tools_tenant_slug_uidx on public.tools (tenant_id, slug);

alter table public.agencies alter column tenant_id set not null;
alter table public.tools alter column tenant_id set not null;
alter table public.reservations alter column tenant_id set not null;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.tenants enable row level security;
alter table public.tenant_memberships enable row level security;
alter table public.quotes enable row level security;

drop policy if exists "tenants_select_member" on public.tenants;
create policy "tenants_select" on public.tenants
  for select using (
    allow_public_catalog = true
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = tenants.id and m.user_id = auth.uid()
    )
  );

drop policy if exists "memberships_rw_self" on public.tenant_memberships;
create policy "memberships_select_own" on public.tenant_memberships
  for select using (user_id = auth.uid());

-- Agences
drop policy if exists "agencies_select_public" on public.agencies;
drop policy if exists "agencies_select" on public.agencies;
create policy "agencies_select" on public.agencies
  for select using (
    exists (
      select 1 from public.tenants t
      where t.id = agencies.tenant_id
        and (
          t.allow_public_catalog = true
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = agencies.tenant_id and m.user_id = auth.uid()
          )
        )
    )
  );

-- Tools
drop policy if exists "tools_select_public" on public.tools;
drop policy if exists "tools_select" on public.tools;
create policy "tools_select" on public.tools
  for select using (
    (
      is_published = true
      and exists (
        select 1 from public.tenants t
        where t.id = tools.tenant_id and t.allow_public_catalog = true
      )
    )
    or auth.uid() = owner_id
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = tools.tenant_id and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "tools_insert_loueur_admin" on public.tools;
drop policy if exists "tools_insert" on public.tools;
create policy "tools_insert" on public.tools
  for insert with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or (
      exists (
        select 1 from public.tenant_memberships m
        where m.tenant_id = tools.tenant_id and m.user_id = auth.uid()
          and m.role in ('owner', 'admin', 'staff', 'loueur')
      )
    )
  );

drop policy if exists "tools_update_owner_admin" on public.tools;
drop policy if exists "tools_update" on public.tools;
create policy "tools_update" on public.tools
  for update using (
    auth.uid() = owner_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = tools.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
  );

-- tool_date_availability
drop policy if exists "tda_select" on public.tool_date_availability;
create policy "tda_select" on public.tool_date_availability
  for select using (
    exists (
      select 1 from public.tools t
      join public.tenants x on x.id = t.tenant_id
      where t.id = tool_date_availability.tool_id
        and (
          x.allow_public_catalog = true
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id and m.user_id = auth.uid()
          )
          or auth.uid() = t.owner_id
        )
    )
  );

drop policy if exists "tda_insert_owner" on public.tool_date_availability;
drop policy if exists "tda_update_owner" on public.tool_date_availability;
drop policy if exists "tda_delete_owner" on public.tool_date_availability;

create policy "tda_insert_owner" on public.tool_date_availability
  for insert with check (
    exists (
      select 1 from public.tools t
      where t.id = tool_id
        and (
          t.owner_id = auth.uid()
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id and m.user_id = auth.uid()
              and m.role in ('owner', 'admin', 'staff', 'loueur')
          )
        )
    )
  );

create policy "tda_update_owner" on public.tool_date_availability
  for update using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id
        and (
          t.owner_id = auth.uid()
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id and m.user_id = auth.uid()
              and m.role in ('owner', 'admin', 'staff', 'loueur')
          )
        )
    )
  );

create policy "tda_delete_owner" on public.tool_date_availability
  for delete using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id
        and (
          t.owner_id = auth.uid()
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id and m.user_id = auth.uid()
              and m.role in ('owner', 'admin', 'staff', 'loueur')
          )
        )
    )
  );

-- Reservations
drop policy if exists "res_select" on public.reservations;
create policy "res_select" on public.reservations
  for select using (
    client_id = auth.uid()
    or exists (
      select 1 from public.tools t
      where t.id = reservations.tool_id and t.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = reservations.tenant_id and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "res_insert_client" on public.reservations;
create policy "res_insert_client" on public.reservations
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.tools t
      where t.id = tool_id and t.tenant_id = reservations.tenant_id
    )
  );

drop policy if exists "res_update_owner_admin" on public.reservations;
create policy "res_update_owner_admin" on public.reservations
  for update using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id and t.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = reservations.tenant_id and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'loueur'))
  );

drop policy if exists "quotes_select" on public.quotes;
drop policy if exists "quotes_insert" on public.quotes;
drop policy if exists "quotes_update" on public.quotes;
drop policy if exists "quotes_delete" on public.quotes;
drop policy if exists "quotes_write" on public.quotes;

create policy "quotes_select" on public.quotes
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
    )
  );

create policy "quotes_insert" on public.quotes
  for insert with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
  );

create policy "quotes_update" on public.quotes
  for update using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
  );

create policy "quotes_delete" on public.quotes
  for delete using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
  );

insert into public.quotes (tenant_id, reference, client_name, status, amount_ttc_cents)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'DEV-2026-001',
  'Client démo',
  'draft',
  15000
)
on conflict (tenant_id, reference) do nothing;
