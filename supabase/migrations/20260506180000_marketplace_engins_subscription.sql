-- LOC INTER TP — Marketplace : profils d’offre (Free / Pro / Enterprise), engins enrichis,
-- limite « Free : 3 publications / mois civil », mise en avant (featured) pour Pro+.

-- ---------------------------------------------------------------------------
-- Profils marketplace (liés à auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.marketplace_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free'
    check (tier in ('free', 'pro', 'enterprise')),
  stripe_customer_id text,
  stripe_subscription_id text,
  updated_at timestamptz not null default now ()
);

create index if not exists marketplace_profiles_tier_idx
  on public.marketplace_profiles (tier);

comment on table public.marketplace_profiles is 'LOC INTER TP marketplace — palier tarifaire synchronisable avec Stripe.';
comment on column public.marketplace_profiles.tier is 'free : 3 engins publiés / mois ; pro / enterprise : illimité (logique métier + featured).';

-- ---------------------------------------------------------------------------
-- Colonnes engins : auteur, mise en avant, tenant optionnel
-- ---------------------------------------------------------------------------
alter table public.engins
  add column if not exists published_by uuid references auth.users (id),
  add column if not exists featured boolean not null default false,
  add column if not exists tenant_id uuid;

create index if not exists engins_published_by_created_idx
  on public.engins (published_by, created_at desc);

create index if not exists engins_featured_idx
  on public.engins (featured)
  where featured = true;

comment on column public.engins.published_by is 'Utilisateur ayant publié l’annonce (quota Free).';
comment on column public.engins.featured is 'Mise en avant catalogue — réservé Pro / Enterprise.';
comment on column public.engins.tenant_id is 'Optionnel — isolation multi-tenant future.';

-- ---------------------------------------------------------------------------
-- Règles : quota mensuel Free + featured réservé aux offres payantes
-- ---------------------------------------------------------------------------
create or replace function public.enforce_engin_publication_rules ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  tier_val text;
  cnt_month int;
begin
  -- Seeds / imports sans auteur : pas de quota
  if tg_op = 'INSERT' and new.published_by is null then
    return new;
  end if;

  -- Mises à jour sans changement d’offre ou d’auteur : pas de re-contrôle
  if tg_op = 'UPDATE' then
    if new.featured is distinct from old.featured
       or new.published_by is distinct from old.published_by then
      null;
    else
      return new;
    end if;
  end if;

  if new.published_by is null then
    return new;
  end if;

  select mp.tier into tier_val
  from public.marketplace_profiles mp
  where mp.user_id = new.published_by;

  if tier_val is null then
    tier_val := 'free';
  end if;

  if new.featured = true and tier_val = 'free' then
    raise exception 'La mise en avant (featured) est réservée aux offres Pro et Enterprise.';
  end if;

  if tg_op = 'INSERT' and tier_val = 'free' then
    select count(*) into cnt_month
    from public.engins e
    where e.published_by = new.published_by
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

grant select, insert, update, delete on table public.marketplace_profiles to authenticated, service_role;
grant select on table public.marketplace_profiles to anon;

-- ---------------------------------------------------------------------------
-- Realtime (profils — compteurs dashboard ; optionnel)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'marketplace_profiles'
  ) then
    alter publication supabase_realtime add table public.marketplace_profiles;
  end if;
end $$;

alter table public.marketplace_profiles disable row level security;
