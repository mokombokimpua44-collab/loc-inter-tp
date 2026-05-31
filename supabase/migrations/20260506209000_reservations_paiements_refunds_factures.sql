-- LOC INTER TP — Réservations: paiement RDV, factures, remboursements.

alter table public.engin_reservations
  add column if not exists paid boolean not null default false,
  add column if not exists paid_at timestamptz,
  add column if not exists stripe_session_id text,
  add column if not exists stripe_payment_intent_id text,
  add column if not exists stripe_invoice_id text,
  add column if not exists receipt_url text,
  add column if not exists invoice_pdf_url text,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancelled_reason text,
  add column if not exists refund_id text,
  add column if not exists refund_status text;

create index if not exists engin_reservations_paid_idx
  on public.engin_reservations (paid, paid_at desc);

create table if not exists public.reservation_payments (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.engin_reservations(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  engin_id uuid not null references public.engins(id) on delete cascade,
  amount_eur numeric(12, 2) not null check (amount_eur >= 0),
  currency text not null default 'eur',
  status text not null default 'created' check (status in ('created','paid','refunded','failed','cancelled')),
  stripe_session_id text,
  stripe_payment_intent_id text,
  stripe_invoice_id text,
  receipt_url text,
  invoice_pdf_url text,
  refund_id text,
  refund_status text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz
);

create unique index if not exists reservation_payments_reservation_uidx
  on public.reservation_payments (reservation_id);
create index if not exists reservation_payments_requester_idx
  on public.reservation_payments (requester_id, created_at desc);
create index if not exists reservation_payments_engin_idx
  on public.reservation_payments (engin_id, created_at desc);

alter table public.reservation_payments enable row level security;

-- Le locataire voit ses paiements ; le propriétaire de l'engin voit aussi.
create policy "reservation_payments_select_participants"
  on public.reservation_payments
  for select
  using (
    auth.uid() = requester_id
    or exists (
      select 1
      from public.engins e
      where e.id = reservation_payments.engin_id
        and (e.user_id = auth.uid() or e.published_by = auth.uid())
    )
  );

create policy "reservation_payments_insert_own"
  on public.reservation_payments
  for insert
  with check (auth.uid() = requester_id);

grant select, insert on table public.reservation_payments to authenticated;

