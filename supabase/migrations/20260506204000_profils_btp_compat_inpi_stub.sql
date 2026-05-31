-- LOC INTER TP — Table de compatibilité "profils_btp" + statut vérif SIRET (INPI).
-- NOTE : le produit utilise aussi des tables normalisées (profiles, portfolio_items, profile_certifications).

create table if not exists public.profils_btp (
  user_id uuid primary key references auth.users (id) on delete cascade,
  siret text unique,
  certifications jsonb[] not null default '{}'::jsonb[],
  portfolio jsonb[] not null default '{}'::jsonb[],
  specialites text[] not null default '{}'::text[],
  inpi_status text not null default 'unverified'
    check (inpi_status in ('unverified', 'pending', 'verified', 'failed')),
  inpi_verified_at timestamptz,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

comment on table public.profils_btp is 'LOC INTER TP — profil BTP complet (table compat) : certifs, portfolio, spécialités, SIRET.';

alter table public.profils_btp enable row level security;
create policy "profils_btp_select_public" on public.profils_btp
  for select using (true);
create policy "profils_btp_upsert_own" on public.profils_btp
  for insert with check (auth.uid() = user_id);
create policy "profils_btp_update_own" on public.profils_btp
  for update using (auth.uid() = user_id);

grant select on table public.profils_btp to anon, authenticated;
grant insert, update on table public.profils_btp to authenticated;

