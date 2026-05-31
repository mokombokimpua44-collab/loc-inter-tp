-- LOC INTER TP — Extension catalogue engins + chantiers + notifications temps réel.
-- Idempotent : ADD COLUMN IF NOT EXISTS, CREATE TABLE IF NOT EXISTS.

-- ---------------------------------------------------------------------------
-- 1. Engins étendus (métier BTP / dispo / stock)
-- ---------------------------------------------------------------------------
alter table public.engins
  add column if not exists categorie text,
  add column if not exists puissance_j integer,
  add column if not exists puissance numeric(12, 2),
  add column if not exists dispo_dates jsonb not null default '[]'::jsonb,
  add column if not exists gps jsonb,
  add column if not exists stock_consommable integer;

comment on column public.engins.categorie is
  'Famille métier : terrassement, demolition, beton, levage, etc.';
comment on column public.engins.puissance_j is
  'Indice / classe J (ex. 11–45) pour engins de terrassement, si applicable.';
comment on column public.engins.puissance is
  'Puissance générique (ex. kVA groupe, kW) — unité métier côté app.';
comment on column public.engins.dispo_dates is
  'Créneaux dispo : tableau JSON de dates ISO, ex. ["2026-05-07","2026-05-10"].';
comment on column public.engins.gps is
  'Position indicative : {"lat":48.85,"lng":2.35}';
comment on column public.engins.stock_consommable is
  'Stock optionnel (ex. sacs sable, consommables liés à la ligne).';

create index if not exists engins_categorie_idx on public.engins (categorie)
  where categorie is not null;

create index if not exists engins_dispo_dates_gin on public.engins using gin (dispo_dates)
  where dispo_dates is not null and dispo_dates != '[]'::jsonb;

-- ---------------------------------------------------------------------------
-- 2. Chantiers (planning journalier, marge, alertes métier)
-- ---------------------------------------------------------------------------
create table if not exists public.chantiers (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  planning jsonb not null default '{}'::jsonb,
  marge_reelle numeric(14, 2),
  alertes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

create index if not exists chantiers_user_id_idx on public.chantiers (user_id);
create index if not exists chantiers_updated_idx on public.chantiers (updated_at desc);

comment on table public.chantiers is 'LOC INTER TP — planning chantier (engins, dates, équipes) + alertes JSON.';
comment on column public.chantiers.planning is 'Données planning (drag-drop, affectations engins / équipes).';
comment on column public.chantiers.marge_reelle is 'Marge réalisée ou suivie sur le chantier.';
comment on column public.chantiers.alertes is 'Alertes métier, ex. suggestion d’engins similaires.';

alter table public.chantiers disable row level security;

grant select, insert, update, delete on table public.chantiers to authenticated, service_role;
grant select on table public.chantiers to anon;

-- ---------------------------------------------------------------------------
-- 3. Notifications (alertes utilisateur, lecture optionnelle)
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now ()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id)
  where read_at is null;

comment on table public.notifications is 'LOC INTER TP — notifications / alertes temps réel côté client.';
comment on column public.notifications.type is 'Code métier : alerte_stock, engin_similaire, planning, etc.';
comment on column public.notifications.data is 'Charge utile JSON (liens, ids, texte affichable).';

alter table public.notifications disable row level security;

grant select, insert, update, delete on table public.notifications to authenticated, service_role;
grant select on table public.notifications to anon;

-- Realtime : alertes
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- Optionnel : suivi live du planning chantier
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chantiers'
  ) then
    alter publication supabase_realtime add table public.chantiers;
  end if;
end $$;
