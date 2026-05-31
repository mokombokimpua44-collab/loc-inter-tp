-- LOC INTER TP — Profils vérifiés + matching intelligent (MVP).
-- Objectif : portfolio chantiers, certifications, SIRET vérifié (statut), notation 360°,
-- et recherche "sous-traitant maçon Paris" / "électricien RGE Nantes".

-- ---------------------------------------------------------------------------
-- 1) Extensions utiles
-- ---------------------------------------------------------------------------
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 2) Profiles : champs métier + vérification
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists metier text,
  add column if not exists ville text,
  add column if not exists bio text,
  add column if not exists siret_verified boolean not null default false,
  add column if not exists siret_verified_at timestamptz,
  add column if not exists rating_quality numeric(3, 2),
  add column if not exists rating_delay numeric(3, 2),
  add column if not exists rating_price numeric(3, 2);

comment on column public.profiles.metier is 'Métier principal (ex. maçon, électricien).';
comment on column public.profiles.ville is 'Ville principale / zone (texte).';
comment on column public.profiles.siret_verified is 'SIRET vérifié via API (INPI) — MVP.';

create index if not exists profiles_metier_trgm_idx
  on public.profiles using gin (metier gin_trgm_ops)
  where metier is not null;

create index if not exists profiles_ville_trgm_idx
  on public.profiles using gin (ville gin_trgm_ops)
  where ville is not null;

create index if not exists profiles_siret_verified_idx
  on public.profiles (siret_verified)
  where siret_verified = true;

-- ---------------------------------------------------------------------------
-- 3) Portfolio chantiers (photos/vidéos)
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid (),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text,
  description text,
  media_urls text[] not null default '{}',
  created_at timestamptz not null default now ()
);

create index if not exists portfolio_profile_created_idx
  on public.portfolio_items (profile_id, created_at desc);

alter table public.portfolio_items enable row level security;
create policy "portfolio_select_public" on public.portfolio_items
  for select using (true);
create policy "portfolio_insert_own" on public.portfolio_items
  for insert with check (auth.uid() = profile_id);
create policy "portfolio_update_own" on public.portfolio_items
  for update using (auth.uid() = profile_id);

grant select, insert, update on table public.portfolio_items to authenticated;
grant select on table public.portfolio_items to anon;

-- ---------------------------------------------------------------------------
-- 4) Certifications (RGE, Qualibat, habilitations)
-- ---------------------------------------------------------------------------
create table if not exists public.profile_certifications (
  id uuid primary key default gen_random_uuid (),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  code text not null,
  label text,
  issuer text,
  valid_until date,
  verified boolean not null default false,
  created_at timestamptz not null default now (),
  unique (profile_id, code)
);

create index if not exists profile_certifications_profile_idx
  on public.profile_certifications (profile_id);
create index if not exists profile_certifications_code_idx
  on public.profile_certifications (code);

alter table public.profile_certifications enable row level security;
create policy "cert_select_public" on public.profile_certifications
  for select using (true);
create policy "cert_insert_own" on public.profile_certifications
  for insert with check (auth.uid() = profile_id);
create policy "cert_update_own" on public.profile_certifications
  for update using (auth.uid() = profile_id);

grant select, insert, update on table public.profile_certifications to authenticated;
grant select on table public.profile_certifications to anon;

-- ---------------------------------------------------------------------------
-- 5) Notations 360° (écritures événementielles)
-- ---------------------------------------------------------------------------
create table if not exists public.profile_ratings (
  id uuid primary key default gen_random_uuid (),
  target_profile_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  quality smallint check (quality between 1 and 5),
  delay smallint check (delay between 1 and 5),
  price smallint check (price between 1 and 5),
  comment text,
  created_at timestamptz not null default now ()
);

create index if not exists profile_ratings_target_idx
  on public.profile_ratings (target_profile_id, created_at desc);

alter table public.profile_ratings enable row level security;
create policy "ratings_select_public" on public.profile_ratings
  for select using (true);
create policy "ratings_insert_auth" on public.profile_ratings
  for insert with check (auth.uid() is not null);

grant select, insert on table public.profile_ratings to authenticated;
grant select on table public.profile_ratings to anon;

-- ---------------------------------------------------------------------------
-- 6) RPC Matching profils (MVP)
-- ---------------------------------------------------------------------------
create or replace function public.match_profils (
  p_query text,
  p_limit int default 15
)
returns table (
  id uuid,
  full_name text,
  company_name text,
  metier text,
  ville text,
  siret text,
  siret_verified boolean,
  rating_quality numeric,
  rating_delay numeric,
  rating_price numeric,
  certifications text[]
)
language sql
stable
set search_path = public
as $$
  with q as (
    select trim(lower(coalesce(p_query, ''))) as t
  ),
  certs as (
    select
      c.profile_id,
      array_agg(distinct c.code order by c.code) as codes
    from public.profile_certifications c
    group by c.profile_id
  )
  select
    p.id,
    p.full_name,
    p.company_name,
    p.metier,
    p.ville,
    p.siret,
    p.siret_verified,
    p.rating_quality,
    p.rating_delay,
    p.rating_price,
    coalesce(c.codes, '{}'::text[]) as certifications
  from public.profiles p
  left join certs c on c.profile_id = p.id
  cross join q
  where
    (p.metier is not null and (lower(p.metier) % q.t or lower(p.metier) like '%' || q.t || '%'))
    or (p.ville is not null and (lower(p.ville) % q.t or lower(p.ville) like '%' || q.t || '%'))
    or (p.company_name is not null and (lower(p.company_name) % q.t or lower(p.company_name) like '%' || q.t || '%'))
  order by
    p.siret_verified desc,
    coalesce(p.rating_quality, 0) desc,
    coalesce(p.rating_delay, 0) desc,
    coalesce(p.rating_price, 0) desc
  limit greatest(1, least(coalesce(p_limit, 15), 50));
$$;

grant execute on function public.match_profils (text, int) to anon, authenticated, service_role;

