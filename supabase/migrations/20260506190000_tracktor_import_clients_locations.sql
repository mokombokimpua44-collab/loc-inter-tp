-- LOC INTER TP — Import Tracktor : clients / historique locations + champs d’unification SIRET.

-- ---------------------------------------------------------------------------
-- 1) Entreprises (SIRET) : clé d’unification nationale
-- ---------------------------------------------------------------------------
create table if not exists public.entreprises (
  id uuid primary key default gen_random_uuid (),
  siret text not null,
  siren text,
  raison_sociale text,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now (),
  unique (siret)
);

comment on table public.entreprises is 'LOC INTER TP — entités unifiées par SIRET (Gesy/Weebati/Xefi).';
comment on column public.entreprises.siret is 'SIRET (14 chiffres), normalisé côté app (digits only).';
comment on column public.entreprises.siren is 'SIREN (9 chiffres), dérivé du SIRET si connu.';

alter table public.entreprises disable row level security;
grant select, insert, update, delete on table public.entreprises to authenticated, service_role;
grant select on table public.entreprises to anon;

-- ---------------------------------------------------------------------------
-- 2) Profiles : SIRET + entreprise + anti-abus bonus Pro
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists siret text,
  add column if not exists entreprise_id uuid references public.entreprises (id),
  add column if not exists bonus_pro_used boolean not null default false;

create index if not exists profiles_siret_idx on public.profiles (siret)
  where siret is not null;
create index if not exists profiles_entreprise_idx on public.profiles (entreprise_id)
  where entreprise_id is not null;

comment on column public.profiles.siret is 'SIRET normalisé (digits only) pour unification des profils.';
comment on column public.profiles.entreprise_id is 'FK vers entreprises (unification nationale).';
comment on column public.profiles.bonus_pro_used is 'Bonus 1 mois Pro déjà consommé (anti-abus).';

-- ---------------------------------------------------------------------------
-- 3) Clients (import Tracktor)
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  tracktor_id text,
  entreprise_id uuid references public.entreprises (id),
  siret text,
  nom text not null,
  email text,
  tel text,
  adresse text,
  ville text,
  code_postal text,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

create index if not exists clients_user_id_idx on public.clients (user_id);
create index if not exists clients_tracktor_id_idx on public.clients (tracktor_id)
  where tracktor_id is not null;
create index if not exists clients_siret_idx on public.clients (siret)
  where siret is not null;

comment on table public.clients is 'LOC INTER TP — clients loueur (import Tracktor / CRM).';

alter table public.clients disable row level security;
grant select, insert, update, delete on table public.clients to authenticated, service_role;
grant select on table public.clients to anon;

-- ---------------------------------------------------------------------------
-- 4) Engins : identifiant Tracktor (pour upsert)
-- ---------------------------------------------------------------------------
alter table public.engins
  add column if not exists tracktor_id text;

create index if not exists engins_tracktor_id_idx on public.engins (tracktor_id)
  where tracktor_id is not null;

comment on column public.engins.tracktor_id is 'Identifiant Tracktor source (import).';

-- ---------------------------------------------------------------------------
-- 5) Historique locations (import Tracktor)
-- ---------------------------------------------------------------------------
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  tracktor_id text,
  engin_id uuid references public.engins (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  date_debut date,
  date_fin date,
  assurance boolean not null default false,
  total numeric(12, 2),
  statut text,
  source text not null default 'tracktor',
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

create index if not exists locations_user_id_idx on public.locations (user_id);
create index if not exists locations_engin_idx on public.locations (engin_id);
create index if not exists locations_client_idx on public.locations (client_id);
create index if not exists locations_tracktor_id_idx on public.locations (tracktor_id)
  where tracktor_id is not null;

comment on table public.locations is 'LOC INTER TP — historique locations (import Tracktor).';

alter table public.locations disable row level security;
grant select, insert, update, delete on table public.locations to authenticated, service_role;
grant select on table public.locations to anon;

