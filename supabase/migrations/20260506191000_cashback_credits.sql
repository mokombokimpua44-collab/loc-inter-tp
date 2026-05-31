-- LOC INTER TP — Cashback : 10% 1er mois (crédit interne).

create table if not exists public.cashback_credits (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount_eur numeric(12, 2) not null check (amount_eur >= 0),
  source text not null default 'stripe',
  stripe_session_id text,
  stripe_event_id text,
  status text not null default 'pending'
    check (status in ('pending', 'granted', 'cancelled')),
  created_at timestamptz not null default now ()
);

create index if not exists cashback_user_created_idx
  on public.cashback_credits (user_id, created_at desc);

create index if not exists cashback_stripe_session_idx
  on public.cashback_credits (stripe_session_id)
  where stripe_session_id is not null;

create index if not exists cashback_stripe_event_idx
  on public.cashback_credits (stripe_event_id)
  where stripe_event_id is not null;

comment on table public.cashback_credits is 'LOC INTER TP — crédits cashback internes (ex. 10% 1er mois).';

alter table public.cashback_credits disable row level security;
grant select, insert, update, delete on table public.cashback_credits to authenticated, service_role;
grant select on table public.cashback_credits to anon;

