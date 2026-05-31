-- LOC INTER TP — Alertes « prix crash » + notifications temps réel.
-- Requiert PostGIS (disponible sur Supabase). Étend public.notifications existante.
--
-- Types métier (exemples) : prix_crash, engin_proche — seul prix_crash est branché ici.

create extension if not exists postgis;

-- ---------------------------------------------------------------------------
-- 1. Géolocalisation profils (opt-in alertes proximité)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists location geography (point, 4326);

comment on column public.profiles.location is
  'Point WGS84 (optionnel) — alertes ST_DWithin avec les engins.';

create index if not exists profiles_location_gist_idx
  on public.profiles using gist (location)
  where location is not null;

-- ---------------------------------------------------------------------------
-- 2. Engins : point géographique dérivé de latitude / longitude
-- ---------------------------------------------------------------------------
alter table public.engins
  add column if not exists location geography (point, 4326);

comment on column public.engins.location is
  'Point WGS84 — rempli depuis latitude/longitude (trigger).';

create index if not exists engins_location_gist_idx
  on public.engins using gist (location)
  where location is not null;

create or replace function public.sync_engin_location_from_latlng ()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.latitude is not null
     and new.longitude is not null
     and new.latitude between -90::double precision and 90::double precision
     and new.longitude between -180::double precision and 180::double precision then
    new.location := st_setsrid (
      st_makepoint (new.longitude, new.latitude),
      4326
    )::geography;
  else
    new.location := null;
  end if;
  return new;
end;
$$;

drop trigger if exists engins_location_from_latlng_trg on public.engins;

create trigger engins_location_from_latlng_trg
before insert or update of latitude, longitude on public.engins
for each row
execute function public.sync_engin_location_from_latlng ();

-- Backfill location depuis coordonnées existantes
update public.engins e
set
  location = st_setsrid (st_makepoint (e.longitude, e.latitude), 4326)::geography
where e.latitude is not null
  and e.longitude is not null;

-- ---------------------------------------------------------------------------
-- 3. Trigger baisse de prix > 20 % → notifications (rayon 5 km)
-- ---------------------------------------------------------------------------
create or replace function public.alert_prix_crash ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  engin_pt geography;
  promo_pct numeric;
  auteur uuid;
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if old.prix_jour is null or old.prix_jour <= 0 then
    return new;
  end if;
  if new.prix_jour is null or new.prix_jour >= old.prix_jour * 0.8 then
    return new;
  end if;

  promo_pct := round(
    (1 - new.prix_jour / old.prix_jour::numeric) * 100,
    1
  );

  engin_pt := new.location;
  if engin_pt is null
     and new.latitude is not null
     and new.longitude is not null then
    engin_pt := st_setsrid (
      st_makepoint (new.longitude, new.latitude),
      4326
    )::geography;
  end if;

  if engin_pt is null then
    return new;
  end if;

  auteur := coalesce (new.user_id, new.published_by);

  insert into public.notifications (id, user_id, type, data)
  select
    gen_random_uuid (),
    p.id,
    'prix_crash',
    jsonb_build_object(
      'engin_id', new.id,
      'ville', new.ville,
      'ancien_prix', old.prix_jour,
      'nouveau_prix', new.prix_jour,
      'promo_pct', promo_pct
    )
  from public.profiles p
  where p.location is not null
    and st_dwithin (p.location, engin_pt, 5000)
    and (auteur is null or p.id is distinct from auteur);

  return new;
end;
$$;

comment on function public.alert_prix_crash () is
  'Si prix_jour baisse de plus de 20 %, notifie les profils avec location à moins de 5 km.';

drop trigger if exists engins_prix_crash_trg on public.engins;

create trigger engins_prix_crash_trg
after update of prix_jour on public.engins
for each row
execute function public.alert_prix_crash ();

comment on column public.notifications.type is
  'Code métier : prix_crash, engin_proche, alerte_stock, planning, etc.';
