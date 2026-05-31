-- LOC INTER TP — IA prédictive + IoT tracking + appels d’offres (MVP).

-- ---------------------------------------------------------------------------
-- 1) IA prédictive (agrégats simples)
-- ---------------------------------------------------------------------------
create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid (),
  region text not null,
  type_engin text not null,
  -- ex: {"Q3_2026": 1.3}
  demande_forecast jsonb not null default '{}'::jsonb,
  -- ex: -15 (= -15 %)
  prix_evolution numeric(8, 2),
  created_at timestamptz not null default now ()
);

create index if not exists predictions_region_type_idx
  on public.predictions (region, type_engin);

comment on table public.predictions is 'LOC INTER TP — prévisions (demande/prix) par région et type engin.';

alter table public.predictions enable row level security;
create policy "predictions_select_public" on public.predictions
  for select using (true);

grant select on table public.predictions to anon, authenticated;
grant insert, update, delete on table public.predictions to service_role;

-- ---------------------------------------------------------------------------
-- 2) IoT tracking (dernier état + métriques)
-- ---------------------------------------------------------------------------
create table if not exists public.engins_iot (
  engin_id uuid primary key references public.engins (id) on delete cascade,
  gps jsonb not null default '{}'::jsonb,
  heures real,
  maintenance_due timestamptz,
  updated_at timestamptz not null default now ()
);

create index if not exists engins_iot_updated_idx
  on public.engins_iot (updated_at desc);

comment on table public.engins_iot is 'LOC INTER TP — état IoT (gps, heures moteur, maintenance) par engin.';

alter table public.engins_iot enable row level security;
-- Lecture: propriétaire engin (user_id/published_by)
create policy "engins_iot_select_owner" on public.engins_iot
  for select
  using (
    exists (
      select 1
      from public.engins e
      where e.id = engin_id
        and coalesce(e.user_id, e.published_by) = auth.uid ()
    )
  );
-- Écriture: service role (ingestion device / partenaire)
grant select on table public.engins_iot to authenticated;
grant select, insert, update, delete on table public.engins_iot to service_role;

-- Realtime (optionnel)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'engins_iot'
  ) then
    alter publication supabase_realtime add table public.engins_iot;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3) Appels d’offres (marchés publics / privés)
-- ---------------------------------------------------------------------------
create table if not exists public.appels_offres (
  id uuid primary key default gen_random_uuid (),
  title text,
  montant numeric(14, 2),
  delai date,
  specialites text[] not null default '{}'::text[],
  -- MVP: liste d’entreprises/profils ciblés (club VIP, etc.)
  entreprises_visees uuid[] not null default '{}'::uuid[],
  visibility text not null default 'public'
    check (visibility in ('public', 'vip')),
  created_at timestamptz not null default now ()
);

create index if not exists appels_offres_visibility_idx
  on public.appels_offres (visibility, created_at desc);

comment on table public.appels_offres is 'LOC INTER TP — appels d’offres (marchés publics/privés) + ciblage entreprises.';

alter table public.appels_offres enable row level security;
create policy "appels_offres_select_public_or_targeted" on public.appels_offres
  for select
  using (
    visibility = 'public'
    or auth.uid () = any (entreprises_visees)
  );

grant select on table public.appels_offres to anon, authenticated;
grant insert, update, delete on table public.appels_offres to service_role;

