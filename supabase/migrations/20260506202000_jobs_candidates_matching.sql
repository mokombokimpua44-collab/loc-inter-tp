-- LOC INTER TP — Offres d'emploi / intérim + candidats + matching (MVP).

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 1) Compétences normalisées
-- ---------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid (),
  slug text not null unique,
  label text not null
);

comment on table public.skills is 'LOC INTER TP — compétences normalisées (CACES, métiers, etc.).';

alter table public.skills disable row level security;
grant select, insert, update, delete on table public.skills to authenticated, service_role;
grant select on table public.skills to anon;

-- Seeds simples (idempotent via on conflict)
insert into public.skills (slug, label)
values
  ('conducteur-engins', 'Conducteur d’engins'),
  ('chef-chantier', 'Chef de chantier'),
  ('conducteur-pl', 'Conducteur PL'),
  ('caces-r482', 'CACES R482'),
  ('rge', 'RGE')
on conflict (slug) do update set label = excluded.label;

-- ---------------------------------------------------------------------------
-- 2) Offres
-- ---------------------------------------------------------------------------
create table if not exists public.job_offers (
  id uuid primary key default gen_random_uuid (),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  city text,
  dept text,
  contract_type text not null default 'cdi'
    check (contract_type in ('interim', 'cdd', 'cdi')),
  pay_type text not null default 'hour'
    check (pay_type in ('hour', 'year')),
  pay_amount numeric(14, 2),
  currency text not null default 'EUR',
  description text,
  created_at timestamptz not null default now ()
);

create index if not exists job_offers_city_trgm_idx
  on public.job_offers using gin (city gin_trgm_ops)
  where city is not null;

alter table public.job_offers enable row level security;
create policy "job_offers_select_public" on public.job_offers
  for select using (true);
create policy "job_offers_insert_own" on public.job_offers
  for insert with check (auth.uid() = owner_id);
create policy "job_offers_update_own" on public.job_offers
  for update using (auth.uid() = owner_id);
grant select, insert, update on table public.job_offers to authenticated;
grant select on table public.job_offers to anon;

-- ---------------------------------------------------------------------------
-- 3) Compétences associées aux offres
-- ---------------------------------------------------------------------------
create table if not exists public.job_offer_skills (
  offer_id uuid not null references public.job_offers (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  primary key (offer_id, skill_id)
);

alter table public.job_offer_skills enable row level security;
create policy "job_offer_skills_select_public" on public.job_offer_skills
  for select using (true);
create policy "job_offer_skills_insert_owner" on public.job_offer_skills
  for insert with check (exists (
    select 1 from public.job_offers o where o.id = offer_id and o.owner_id = auth.uid()
  ));
grant select, insert on table public.job_offer_skills to authenticated;
grant select on table public.job_offer_skills to anon;

-- ---------------------------------------------------------------------------
-- 4) Candidats
-- ---------------------------------------------------------------------------
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid (),
  owner_id uuid not null references auth.users (id) on delete cascade,
  full_name text,
  city text,
  dept text,
  headline text,
  cv_text text,
  linkedin_url text,
  created_at timestamptz not null default now ()
);

create index if not exists candidates_city_trgm_idx
  on public.candidates using gin (city gin_trgm_ops)
  where city is not null;

alter table public.candidates enable row level security;
create policy "candidates_select_public" on public.candidates
  for select using (true);
create policy "candidates_insert_own" on public.candidates
  for insert with check (auth.uid() = owner_id);
create policy "candidates_update_own" on public.candidates
  for update using (auth.uid() = owner_id);
grant select, insert, update on table public.candidates to authenticated;
grant select on table public.candidates to anon;

-- Compétences candidat
create table if not exists public.candidate_skills (
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  primary key (candidate_id, skill_id)
);

alter table public.candidate_skills enable row level security;
create policy "candidate_skills_select_public" on public.candidate_skills
  for select using (true);
create policy "candidate_skills_insert_owner" on public.candidate_skills
  for insert with check (exists (
    select 1 from public.candidates c where c.id = candidate_id and c.owner_id = auth.uid()
  ));
grant select, insert on table public.candidate_skills to authenticated;
grant select on table public.candidate_skills to anon;

-- ---------------------------------------------------------------------------
-- 5) Candidatures
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid (),
  offer_id uuid not null references public.job_offers (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  status text not null default 'submitted'
    check (status in ('submitted', 'review', 'accepted', 'rejected')),
  created_at timestamptz not null default now (),
  unique (offer_id, candidate_id)
);

alter table public.applications enable row level security;
create policy "applications_select_participants" on public.applications
  for select using (
    exists (select 1 from public.job_offers o where o.id = offer_id and o.owner_id = auth.uid())
    or exists (select 1 from public.candidates c where c.id = candidate_id and c.owner_id = auth.uid())
  );
create policy "applications_insert_owner" on public.applications
  for insert with check (auth.uid() is not null);
grant select, insert on table public.applications to authenticated;

-- ---------------------------------------------------------------------------
-- 6) RPC matching (simple scoring: compétences + ville)
-- ---------------------------------------------------------------------------
create or replace function public.match_candidates_for_offer (
  p_offer_id uuid,
  p_limit int default 15
)
returns table (
  candidate_id uuid,
  full_name text,
  city text,
  headline text,
  skill_overlap int
)
language sql
stable
set search_path = public
as $$
  with offer_skills as (
    select s.skill_id
    from public.job_offer_skills s
    where s.offer_id = p_offer_id
  ),
  overlap as (
    select
      cs.candidate_id,
      count(*)::int as overlap
    from public.candidate_skills cs
    join offer_skills os on os.skill_id = cs.skill_id
    group by cs.candidate_id
  )
  select
    c.id as candidate_id,
    c.full_name,
    c.city,
    c.headline,
    coalesce(o.overlap, 0)::int as skill_overlap
  from public.candidates c
  left join overlap o on o.candidate_id = c.id
  order by
    coalesce(o.overlap, 0) desc,
    c.created_at desc
  limit greatest(1, least(coalesce(p_limit, 15), 50));
$$;

grant execute on function public.match_candidates_for_offer (uuid, int) to anon, authenticated, service_role;

