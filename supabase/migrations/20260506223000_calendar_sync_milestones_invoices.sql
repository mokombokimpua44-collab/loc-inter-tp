-- LOC INTER TP — Calendrier chantier ↔ disponibilité sous-traitants + alertes (milestone/invoices).

-- ---------------------------------------------------------------------------
-- 1) Disponibilités sous-traitants (créneaux)
-- ---------------------------------------------------------------------------
create table if not exists public.subcontractor_availability (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references auth.users(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'available' check (status in ('available','unavailable')),
  note text,
  created_at timestamptz not null default now(),
  constraint subcontractor_availability_range check (end_at > start_at)
);

create index if not exists subcontractor_availability_profile_idx
  on public.subcontractor_availability (profile_id, start_at);

alter table public.subcontractor_availability disable row level security;
grant select, insert, update, delete on table public.subcontractor_availability to authenticated, service_role;
grant select on table public.subcontractor_availability to anon;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'subcontractor_availability'
  ) then
    alter publication supabase_realtime add table public.subcontractor_availability;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2) Étapes chantier (milestones) + assignation sous-traitant
-- ---------------------------------------------------------------------------
create table if not exists public.chantier_milestones (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id) on delete cascade,
  title text not null,
  trade text,
  assigned_profile_id uuid references auth.users(id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'planned' check (status in ('planned','in_progress','validated','blocked')),
  critical boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chantier_milestones_range check (end_at > start_at)
);

create index if not exists chantier_milestones_chantier_idx
  on public.chantier_milestones (chantier_id, start_at);
create index if not exists chantier_milestones_assigned_idx
  on public.chantier_milestones (assigned_profile_id, start_at)
  where assigned_profile_id is not null;

alter table public.chantier_milestones disable row level security;
grant select, insert, update, delete on table public.chantier_milestones to authenticated, service_role;
grant select on table public.chantier_milestones to anon;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chantier_milestones'
  ) then
    alter publication supabase_realtime add table public.chantier_milestones;
  end if;
end $$;

-- trigger updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tr_chantier_milestones_updated_at on public.chantier_milestones;
create trigger tr_chantier_milestones_updated_at
before update on public.chantier_milestones
for each row execute function public.set_updated_at();

-- Notification: étape validée → entrepreneur (chantier.user_id)
create or replace function public.notify_milestone_validated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chantier_owner uuid;
begin
  if new.status = 'validated' and (old.status is distinct from new.status) then
    select c.user_id into chantier_owner
    from public.chantiers c
    where c.id = new.chantier_id
    limit 1;

    if chantier_owner is not null then
      insert into public.notifications (user_id, type, data)
      values (
        chantier_owner,
        'milestone_validated',
        jsonb_build_object(
          'chantier_id', new.chantier_id,
          'milestone_id', new.id,
          'title', new.title
        )
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists tr_notify_milestone_validated on public.chantier_milestones;
create trigger tr_notify_milestone_validated
after update on public.chantier_milestones
for each row execute function public.notify_milestone_validated();

-- ---------------------------------------------------------------------------
-- 3) Factures B2B (échéances) — alertes “approche échéance”
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid references auth.users(id) on delete set null, -- MVP: référence simple, à normaliser vers Company plus tard
  ref text,
  amount_eur numeric(12,2) not null default 0 check (amount_eur >= 0),
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open','paid','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists invoices_owner_due_idx
  on public.invoices (owner_id, due_at);

alter table public.invoices disable row level security;
grant select, insert, update, delete on table public.invoices to authenticated, service_role;
grant select on table public.invoices to anon;

