-- LOC INTER TP — Modèle demandé :
-- • users → profiles : tenant via default_tenant_id + plan (free | pro | enterprise)
-- • engins : user_id ⟷ published_by, availability (available | reserved | sold), featured
-- • abonnements : user_id, stripe_id, plan, expires_at
--
-- Doit s’exécuter APRÈS 20260510120000_engins_realtime_dev.sql (table engins).
-- Migre marketplace_profiles.tier → profiles.plan puis retire marketplace_profiles.

-- ---------------------------------------------------------------------------
-- 1. profiles.plan
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists plan text not null default 'free'
    check (plan in ('free', 'pro', 'enterprise'));

comment on column public.profiles.plan is 'Palier marketplace : free (quota), pro, enterprise.';
comment on column public.profiles.default_tenant_id is 'Référence tenant (synonyme métier tenant_id).';

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'marketplace_profiles'
  ) then
    update public.profiles p
    set plan = mp.tier
    from public.marketplace_profiles mp
    where mp.user_id = p.id
      and mp.tier in ('free', 'pro', 'enterprise');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. abonnements
-- ---------------------------------------------------------------------------
create table if not exists public.abonnements (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_id text,
  plan text not null
    check (plan in ('free', 'pro', 'enterprise')),
  expires_at timestamptz,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now (),
  unique (user_id)
);

create index if not exists abonnements_stripe_id_idx on public.abonnements (stripe_id)
  where stripe_id is not null;
create index if not exists abonnements_expires_idx on public.abonnements (expires_at);

comment on table public.abonnements is 'LOC INTER TP — suivi abonnement Stripe (stripe_id = sub_… ou référence métier).';
comment on column public.abonnements.stripe_id is 'Identifiant Stripe (subscription, customer, ou chaîne métier).';

grant select, insert, update, delete on table public.abonnements to authenticated, service_role;
grant select on table public.abonnements to anon;

alter table public.abonnements disable row level security;

-- ---------------------------------------------------------------------------
-- 3. engins : user_id, availability ; backfill
-- ---------------------------------------------------------------------------
alter table public.engins
  add column if not exists user_id uuid references auth.users (id),
  add column if not exists availability text not null default 'available'
    check (availability in ('available', 'reserved', 'sold'));

comment on column public.engins.user_id is 'Auteur annonce (aligné published_by).';
comment on column public.engins.availability is 'available | reserved | sold — API marketplace.';
comment on column public.engins.status is 'Statuts FR historiques ; préférer availability pour nouvelle API.';

update public.engins e
set user_id = coalesce(e.user_id, e.published_by)
where e.published_by is not null;

update public.engins e
set availability = case e.status
  when 'disponible' then 'available'
  when 'loue' then 'reserved'
  when 'maintenance' then 'reserved'
  when 'inactif' then 'sold'
  else coalesce(e.availability, 'available')
end;

create index if not exists engins_user_id_created_idx
  on public.engins (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. Règles publication : profiles.plan + synchro user_id / published_by
-- ---------------------------------------------------------------------------
create or replace function public.enforce_engin_publication_rules ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  plan_val text;
  cnt_month int;
  uid uuid;
begin
  if new.user_id is not null and new.published_by is null then
    new.published_by := new.user_id;
  elsif new.published_by is not null and new.user_id is null then
    new.user_id := new.published_by;
  end if;

  uid := coalesce (new.user_id, new.published_by);

  if tg_op = 'INSERT' and uid is null then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.featured is distinct from old.featured
       or new.published_by is distinct from old.published_by
       or new.user_id is distinct from old.user_id then
      null;
    else
      return new;
    end if;
  end if;

  if uid is null then
    return new;
  end if;

  select coalesce (p.plan, 'free') into plan_val
  from public.profiles p
  where p.id = uid;

  if plan_val is null then
    plan_val := 'free';
  end if;

  if new.featured = true and plan_val = 'free' then
    raise exception 'La mise en avant (featured) est réservée aux offres Pro et Enterprise.';
  end if;

  if tg_op = 'INSERT' and plan_val = 'free' then
    select count(*) into cnt_month
    from public.engins e
    where coalesce (e.user_id, e.published_by) = uid
      and date_trunc ('month', e.created_at at time zone 'utc')
        = date_trunc ('month', timezone ('utc', now()));

    if cnt_month >= 3 then
      raise exception 'Plan gratuit : limite de 3 publications d''engins pour ce mois civil.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists engins_publication_rules_trg on public.engins;

create trigger engins_publication_rules_trg
before insert or update on public.engins
for each row
execute function public.enforce_engin_publication_rules ();

-- ---------------------------------------------------------------------------
-- 5. Retrait marketplace_profiles si présent
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'marketplace_profiles'
  ) then
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'marketplace_profiles'
    ) then
      alter publication supabase_realtime drop table public.marketplace_profiles;
    end if;
    drop table public.marketplace_profiles;
  end if;
end $$;
