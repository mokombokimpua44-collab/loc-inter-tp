-- LOC INTER TP — Pointage mobile (GPS périodique, Silae / paie en aval).

create table if not exists public.pointages (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  gps jsonb not null,
  heures numeric(10, 6) not null default 0,
  rtt_abs boolean not null default false,
  created_at timestamptz not null default now ()
);

create index if not exists pointages_user_created_idx
  on public.pointages (user_id, created_at desc);

comment on table public.pointages is 'Relevés GPS pointage (tâche arrière-plan mobile).';
comment on column public.pointages.gps is 'Coordonnées et métadonnées : latitude, longitude, accuracy, etc.';
comment on column public.pointages.heures is 'Durée associée au relevé (ex. 1/60 pour une minute).';
comment on column public.pointages.rtt_abs is 'Indicateur RTT / absence — logique métier Silae à brancher.';

alter table public.pointages enable row level security;

create policy "pointages_select_own"
  on public.pointages for select
  using (auth.uid () = user_id);

create policy "pointages_insert_own"
  on public.pointages for insert
  with check (auth.uid () = user_id);

grant select, insert on table public.pointages to authenticated;
