-- LOC INTER TP — schema v3 (agences, outils, stock, résas, audit)

create extension if not exists "pgcrypto";

-- Agences (multi-sites)
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  adresse text not null,
  lat double precision not null,
  lng double precision not null,
  zone_km integer not null default 25,
  created_at timestamptz not null default now()
);

-- Profils (liés à auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'client' check (role in ('client', 'loueur', 'admin')),
  agency_id uuid references public.agencies (id),
  created_at timestamptz not null default now()
);

-- Outils
create table public.tools (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  category text not null check (category in ('btp', 'plomberie')),
  subcategory text,
  price_per_day_cents integer not null check (price_per_day_cents >= 0),
  agence_id uuid not null references public.agencies (id),
  owner_id uuid references public.profiles (id),
  images text[] not null default '{}',
  specs jsonb not null default '{}',
  stock_status text not null default 'available'
    check (stock_status in ('available', 'limited', 'unavailable')),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index tools_category_idx on public.tools (category);
create index tools_agence_idx on public.tools (agence_id);
create index tools_owner_idx on public.tools (owner_id);

-- Dispo par jour (loueur édite)
create table public.tool_date_availability (
  tool_id uuid not null references public.tools (id) on delete cascade,
  d date not null,
  status text not null check (status in ('full', 'limited', 'none')),
  primary key (tool_id, d)
);

-- Réservations
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.tools (id),
  client_id uuid not null references public.profiles (id),
  agence_id uuid not null references public.agencies (id),
  start_date date not null,
  end_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'deposit_paid', 'paid', 'cancelled', 'rejected', 'completed')),
  amount_ttc_cents integer not null check (amount_ttc_cents >= 0),
  deposit_cents integer not null default 0,
  balance_cents integer not null default 0,
  stripe_session_id text,
  stripe_payment_intent_id text,
  stripe_customer_id text,
  invoice_storage_path text,
  created_at timestamptz not null default now(),
  constraint reservations_dates check (end_date >= start_date)
);

create index reservations_client_idx on public.reservations (client_id);
create index reservations_tool_idx on public.reservations (tool_id);
create index reservations_status_idx on public.reservations (status);

-- Audit
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Realtime (publication manuelle côté dashboard si besoin)
alter publication supabase_realtime add table public.tools;
alter publication supabase_realtime add table public.tool_date_availability;

-- RLS
alter table public.agencies enable row level security;
alter table public.profiles enable row level security;
alter table public.tools enable row level security;
alter table public.tool_date_availability enable row level security;
alter table public.reservations enable row level security;
alter table public.audit_logs enable row level security;

-- Agencies: lecture pour tous authentifiés + anon pour catalogue public
create policy "agencies_select_public" on public.agencies
  for select using (true);

-- Profiles
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Tools: public read published
create policy "tools_select_public" on public.tools
  for select using (is_published = true or auth.uid() = owner_id or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "tools_insert_loueur_admin" on public.tools
  for insert with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.role in ('loueur', 'admin'))
    )
  );

create policy "tools_update_owner_admin" on public.tools
  for update using (
    auth.uid() = owner_id or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- tool_date_availability
create policy "tda_select" on public.tool_date_availability
  for select using (true);

create policy "tda_insert_owner" on public.tool_date_availability
  for insert with check (
    exists (
      select 1 from public.tools t
      where t.id = tool_id and (t.owner_id = auth.uid() or exists (
        select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
      ))
    )
  );

create policy "tda_update_owner" on public.tool_date_availability
  for update using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id and (t.owner_id = auth.uid() or exists (
        select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
      ))
    )
  );

create policy "tda_delete_owner" on public.tool_date_availability
  for delete using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id and (t.owner_id = auth.uid() or exists (
        select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
      ))
    )
  );

-- reservations
create policy "res_select" on public.reservations
  for select using (
    client_id = auth.uid()
    or exists (
      select 1 from public.tools t
      where t.id = tool_id and t.owner_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "res_insert_client" on public.reservations
  for insert with check (client_id = auth.uid());

create policy "res_update_owner_admin" on public.reservations
  for update using (
    exists (
      select 1 from public.tools t
      where t.id = tool_id and t.owner_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'loueur'))
  );

-- audit: admin only read, system insert via service role in API
create policy "audit_admin" on public.audit_logs
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Trigger: créer profile à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'client')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
