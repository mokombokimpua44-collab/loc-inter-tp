-- LOC INTER TP — Événements + clubs (MVP communauté).

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 1) Events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid (),
  title text not null,
  kind text not null default 'salon'
    check (kind in ('salon', 'afterwork', 'webinaire')),
  city text,
  region text,
  starts_at timestamptz,
  ends_at timestamptz,
  location_text text,
  url text,
  description text,
  created_at timestamptz not null default now ()
);

create index if not exists events_city_trgm_idx
  on public.events using gin (city gin_trgm_ops)
  where city is not null;

alter table public.events enable row level security;
create policy "events_select_public" on public.events
  for select using (true);
grant select on table public.events to anon, authenticated;

-- RSVP (utilisateur connecté)
create table if not exists public.event_rsvps (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'going'
    check (status in ('going', 'interested', 'not_going')),
  created_at timestamptz not null default now (),
  primary key (event_id, user_id)
);

alter table public.event_rsvps enable row level security;
create policy "event_rsvps_select_own" on public.event_rsvps
  for select using (auth.uid() = user_id);
create policy "event_rsvps_upsert_own" on public.event_rsvps
  for insert with check (auth.uid() = user_id);
create policy "event_rsvps_update_own" on public.event_rsvps
  for update using (auth.uid() = user_id);

grant select, insert, update on table public.event_rsvps to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Clubs
-- ---------------------------------------------------------------------------
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid (),
  title text not null,
  city text,
  region text,
  description text,
  created_at timestamptz not null default now ()
);

alter table public.clubs enable row level security;
create policy "clubs_select_public" on public.clubs
  for select using (true);
grant select on table public.clubs to anon, authenticated;

create table if not exists public.club_memberships (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member'
    check (role in ('member', 'moderator', 'owner')),
  created_at timestamptz not null default now (),
  primary key (club_id, user_id)
);

alter table public.club_memberships enable row level security;
create policy "club_memberships_select_own" on public.club_memberships
  for select using (auth.uid() = user_id);
create policy "club_memberships_insert_own" on public.club_memberships
  for insert with check (auth.uid() = user_id);
create policy "club_memberships_delete_own" on public.club_memberships
  for delete using (auth.uid() = user_id);

grant select, insert, delete on table public.club_memberships to authenticated;

