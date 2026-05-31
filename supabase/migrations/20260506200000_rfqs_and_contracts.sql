-- LOC INTER TP — RFQ + contrats (socle).

create table if not exists public.rfqs (
  id uuid primary key default gen_random_uuid (),
  requester_id uuid not null references auth.users (id) on delete cascade,
  query_text text not null,
  filters jsonb not null default '{}'::jsonb,
  quantite int not null default 1,
  budget_max numeric(14, 2),
  distance_km numeric(10, 2),
  created_at timestamptz not null default now ()
);

create index if not exists rfqs_requester_created_idx
  on public.rfqs (requester_id, created_at desc);

alter table public.rfqs enable row level security;
create policy "rfqs_select_own"
  on public.rfqs for select
  using (auth.uid () = requester_id);
create policy "rfqs_insert_own"
  on public.rfqs for insert
  with check (auth.uid () = requester_id);
grant select, insert on table public.rfqs to authenticated;

-- Contrats (eSign / paiement échelonné) — stub
create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid (),
  rfq_id uuid references public.rfqs (id) on delete set null,
  engin_id uuid references public.engins (id) on delete set null,
  buyer_id uuid references auth.users (id) on delete set null,
  seller_id uuid references auth.users (id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'signed', 'cancelled')),
  payment_plan jsonb not null default '{}'::jsonb,
  esign_provider text,
  esign_envelope_id text,
  created_at timestamptz not null default now ()
);

create index if not exists contracts_created_idx on public.contracts (created_at desc);

alter table public.contracts enable row level security;
create policy "contracts_select_participants"
  on public.contracts for select
  using (auth.uid () = buyer_id or auth.uid () = seller_id);
create policy "contracts_insert_participants"
  on public.contracts for insert
  with check (auth.uid () = buyer_id or auth.uid () = seller_id);
grant select, insert on table public.contracts to authenticated;

