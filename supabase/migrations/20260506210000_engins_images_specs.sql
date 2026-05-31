-- LOC INTER TP — Engins premium: photos HD + specs techniques.

alter table public.engins
  add column if not exists images text[] not null default array[]::text[],
  add column if not exists specs jsonb not null default '{}'::jsonb;

comment on column public.engins.images is
  'Photos HD (URLs) pour la fiche engin / cards premium.';
comment on column public.engins.specs is
  'Spécifications techniques (JSON) : hauteur_m, portee_m, poids_t, puissance_kw, etc.';

create index if not exists engins_images_gin_idx
  on public.engins using gin (images);

