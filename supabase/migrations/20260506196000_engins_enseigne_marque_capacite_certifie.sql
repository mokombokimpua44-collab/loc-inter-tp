-- LOC INTER TP — Engins : enseigne/marque + capacité + certification CE.

alter table public.engins
  add column if not exists capacite text,
  add column if not exists certifie_ce boolean not null default true;

comment on column public.engins.capacite is 'Capacité libre (ex. 20T, 50kVA, 12m).';
comment on column public.engins.certifie_ce is 'Indique si l’engin est certifié CE (défaut: true).';

-- Index perf (idempotent)
create index if not exists engins_enseigne_marque_idx
  on public.engins (enseigne, marque)
  where enseigne is not null or marque is not null;

