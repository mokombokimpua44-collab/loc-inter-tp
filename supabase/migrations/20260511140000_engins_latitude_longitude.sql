-- LOC INTER TP — Coordonnées catalogue pour tri « proche de moi » (chatbot).
alter table public.engins
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

comment on column public.engins.latitude is 'Latitude WGS84 (optionnel, ex. centre ville annonce).';
comment on column public.engins.longitude is 'Longitude WGS84 (optionnel).';

create index if not exists engins_lat_lng_idx
  on public.engins (latitude, longitude)
  where latitude is not null and longitude is not null;

-- Point Paris centre pour annonces dont la ville contient « paris »
update public.engins
set
  latitude = 48.8566,
  longitude = 2.3522
where ville ilike '%paris%';
