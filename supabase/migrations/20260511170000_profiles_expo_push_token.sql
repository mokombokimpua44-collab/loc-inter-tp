-- Token Expo Push (optionnel) pour envois hors Realtime client (Edge / cron).
alter table public.profiles
  add column if not exists expo_push_token text;

comment on column public.profiles.expo_push_token is
  'Expo Push Token — enregistré par l’app mobile pour notifications distantes.';

create index if not exists profiles_expo_push_token_idx
  on public.profiles (expo_push_token)
  where expo_push_token is not null;
