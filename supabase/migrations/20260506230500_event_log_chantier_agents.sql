-- LOC INTER TP — Event log (traçabilité) + réserves (non-conformités) + daily reports.

create table if not exists public.event_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  context_type text not null,
  context_id uuid,
  action text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists event_log_ctx_idx on public.event_log (context_type, context_id, created_at desc);
create index if not exists event_log_actor_idx on public.event_log (actor_id, created_at desc);

alter table public.event_log disable row level security;
grant select, insert, update, delete on table public.event_log to authenticated, service_role;
grant select on table public.event_log to anon;

-- Réserves / non-conformités
create table if not exists public.chantier_reserves (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  title text not null,
  lot text,
  location text,
  description text not null,
  severity text not null default 'moyen' check (severity in ('faible','moyen','eleve')),
  due_at date,
  expected_effect text,
  status text not null default 'open' check (status in ('open','fixed','verified','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chantier_reserves_chantier_idx on public.chantier_reserves (chantier_id, created_at desc);

alter table public.chantier_reserves disable row level security;
grant select, insert, update, delete on table public.chantier_reserves to authenticated, service_role;
grant select on table public.chantier_reserves to anon;

-- Comptes-rendus quotidiens
create table if not exists public.chantier_daily_reports (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  report_date date not null,
  notes_raw text,
  report_struct jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (chantier_id, report_date)
);

create index if not exists chantier_daily_reports_idx on public.chantier_daily_reports (chantier_id, report_date desc);

alter table public.chantier_daily_reports disable row level security;
grant select, insert, update, delete on table public.chantier_daily_reports to authenticated, service_role;
grant select on table public.chantier_daily_reports to anon;

