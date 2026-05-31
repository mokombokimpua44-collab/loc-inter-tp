-- LOC INTER TP — Ingestion AO publics (sources externes) + dédup + recherche.

create extension if not exists pg_trgm;

create table if not exists public.public_tenders (
  id uuid primary key default gen_random_uuid(),
  source text not null,               -- ex: "marches-publics.info", "boamp", etc.
  source_uid text not null,           -- identifiant stable côté source
  title text not null,
  city text,
  department text,
  budget_eur numeric(14,2),
  due_at date,
  start_at date,
  url text,
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_uid)
);

create index if not exists public_tenders_due_idx
  on public.public_tenders (due_at);
create index if not exists public_tenders_city_trgm_idx
  on public.public_tenders using gin (city gin_trgm_ops)
  where city is not null;
create index if not exists public_tenders_title_trgm_idx
  on public.public_tenders using gin (title gin_trgm_ops);

alter table public.public_tenders enable row level security;
create policy "public_tenders_select_public" on public.public_tenders for select using (true);
grant select on table public.public_tenders to anon, authenticated;
grant insert, update, delete on table public.public_tenders to service_role;

-- Realtime (optionnel)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'public_tenders'
  ) then
    alter publication supabase_realtime add table public.public_tenders;
  end if;
end $$;

