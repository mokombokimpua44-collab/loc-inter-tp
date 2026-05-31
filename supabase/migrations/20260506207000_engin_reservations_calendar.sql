-- LOC INTER TP — Réservation engins (créneaux) + anti-chevauchement (Doctolib-like).

create extension if not exists btree_gist;

create table if not exists public.engin_reservations (
  id uuid primary key default gen_random_uuid (),
  engin_id uuid not null references public.engins (id) on delete cascade,
  requester_id uuid not null references auth.users (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'rejected')),
  created_at timestamptz not null default now (),
  constraint engin_reservations_dates check (end_at > start_at)
);

create index if not exists engin_reservations_engin_start_idx
  on public.engin_reservations (engin_id, start_at asc);

-- Pas de chevauchement par engin pour les réservations actives.
-- (Postgres gère l’exclusion, plus fiable que du code front.)
alter table public.engin_reservations
  add constraint engin_reservations_no_overlap
  exclude using gist (
    engin_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status in ('pending', 'confirmed'));

comment on table public.engin_reservations is 'LOC INTER TP — créneaux de réservation engins (planning).';

alter table public.engin_reservations enable row level security;

-- Select : propriétaire de l’engin ou demandeur.
create policy "engin_reservations_select_participants"
  on public.engin_reservations for select
  using (
    auth.uid () = requester_id
    or exists (
      select 1
      from public.engins e
      where e.id = engin_id
        and coalesce(e.user_id, e.published_by) = auth.uid ()
    )
  );

-- Insert : l’utilisateur connecté est le demandeur.
create policy "engin_reservations_insert_own"
  on public.engin_reservations for insert
  with check (auth.uid () = requester_id);

-- Update : propriétaire peut confirmer/rejeter, demandeur peut annuler.
create policy "engin_reservations_update_participants"
  on public.engin_reservations for update
  using (
    auth.uid () = requester_id
    or exists (
      select 1
      from public.engins e
      where e.id = engin_id
        and coalesce(e.user_id, e.published_by) = auth.uid ()
    )
  );

grant select, insert, update on table public.engin_reservations to authenticated;

-- Realtime
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'engin_reservations'
  ) then
    alter publication supabase_realtime add table public.engin_reservations;
  end if;
end $$;

