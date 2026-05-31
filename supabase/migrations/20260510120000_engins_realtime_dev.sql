-- Table démo « engins » (projet loc-inter-tp) — schéma catalogue simplifié.
-- Dev : RLS désactivé. Realtime activé sur la publication Supabase.

create table if not exists public.engins (
  id uuid primary key default gen_random_uuid(),
  ville text not null,
  type text not null,
  prix_jour numeric(12, 2) not null check (prix_jour >= 0),
  tel text,
  status text not null default 'disponible'
    check (status in ('disponible', 'loue', 'maintenance', 'inactif')),
  created_at timestamptz not null default now()
);

create index if not exists engins_ville_idx on public.engins (ville);
create index if not exists engins_type_idx on public.engins (type);
create index if not exists engins_status_idx on public.engins (status);

comment on table public.engins is 'LOC INTER TP — lignes engins (ville, type, prix/jour). Dev : sans RLS ; prod : activer RLS + policies.';
comment on column public.engins.prix_jour is 'Prix location par jour (€ TTC ou HT selon votre règle métier).';
comment on column public.engins.status is 'Statut opérationnel de la ligne catalogue.';

-- Realtime ON (idempotent)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'engins'
  ) then
    alter publication supabase_realtime add table public.engins;
  end if;
end $$;

-- RLS OFF (dev explicite)
alter table public.engins disable row level security;

grant select, insert, update, delete on table public.engins to anon, authenticated, service_role;
