-- LOC INTER TP — Conformité (stubs) : DSN / DUME / BIM (BIM 360, etc.)
-- Objectif : poser un modèle durable sans implémenter les connecteurs externes.

-- ---------------------------------------------------------------------------
-- 1) DSN (déclarations sociales)
-- ---------------------------------------------------------------------------
create table if not exists public.dsn_exports (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'submitted', 'accepted', 'rejected')),
  provider text,
  file_url text,
  errors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now ()
);

create index if not exists dsn_exports_user_period_idx
  on public.dsn_exports (user_id, period_start desc);

alter table public.dsn_exports enable row level security;
create policy "dsn_exports_select_own" on public.dsn_exports
  for select using (auth.uid() = user_id);
create policy "dsn_exports_insert_own" on public.dsn_exports
  for insert with check (auth.uid() = user_id);
create policy "dsn_exports_update_own" on public.dsn_exports
  for update using (auth.uid() = user_id);
grant select, insert, update on table public.dsn_exports to authenticated;

-- ---------------------------------------------------------------------------
-- 2) DUME (marchés publics)
-- ---------------------------------------------------------------------------
create table if not exists public.dume_profiles (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  siret text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

create index if not exists dume_profiles_user_idx
  on public.dume_profiles (user_id);

alter table public.dume_profiles enable row level security;
create policy "dume_profiles_select_own" on public.dume_profiles
  for select using (auth.uid() = user_id);
create policy "dume_profiles_upsert_own" on public.dume_profiles
  for insert with check (auth.uid() = user_id);
create policy "dume_profiles_update_own" on public.dume_profiles
  for update using (auth.uid() = user_id);
grant select, insert, update on table public.dume_profiles to authenticated;

create table if not exists public.dume_submissions (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  appel_offre_id uuid references public.appels_offres (id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'signed', 'submitted')),
  file_url text,
  created_at timestamptz not null default now ()
);

create index if not exists dume_submissions_user_idx
  on public.dume_submissions (user_id, created_at desc);

alter table public.dume_submissions enable row level security;
create policy "dume_submissions_select_own" on public.dume_submissions
  for select using (auth.uid() = user_id);
create policy "dume_submissions_insert_own" on public.dume_submissions
  for insert with check (auth.uid() = user_id);
grant select, insert on table public.dume_submissions to authenticated;

-- ---------------------------------------------------------------------------
-- 3) BIM (connexion + sync)
-- ---------------------------------------------------------------------------
create table if not exists public.bim_connections (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null default 'bim360',
  status text not null default 'disconnected'
    check (status in ('disconnected', 'connected', 'error')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

create index if not exists bim_connections_user_idx
  on public.bim_connections (user_id);

alter table public.bim_connections enable row level security;
create policy "bim_connections_select_own" on public.bim_connections
  for select using (auth.uid() = user_id);
create policy "bim_connections_upsert_own" on public.bim_connections
  for insert with check (auth.uid() = user_id);
create policy "bim_connections_update_own" on public.bim_connections
  for update using (auth.uid() = user_id);
grant select, insert, update on table public.bim_connections to authenticated;

