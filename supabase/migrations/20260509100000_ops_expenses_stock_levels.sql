-- LOC INTER TP — Dépenses opérationnelles + niveaux de stock numériques (seuil minimum)

-- ---------------------------------------------------------------------------
-- Dépenses (compta / charges)
-- ---------------------------------------------------------------------------
create table if not exists public.ops_expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  label text not null,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'cancelled')),
  amount_ttc_cents integer not null default 0 check (amount_ttc_cents >= 0),
  expense_date date not null default (current_date),
  category text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ops_expenses_tenant_idx on public.ops_expenses (tenant_id);
create index if not exists ops_expenses_tenant_date_idx on public.ops_expenses (tenant_id, expense_date desc);

alter table public.ops_expenses enable row level security;

drop policy if exists "ops_expenses_select" on public.ops_expenses;
create policy "ops_expenses_select" on public.ops_expenses
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_expenses.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "ops_expenses_write" on public.ops_expenses;
create policy "ops_expenses_write" on public.ops_expenses
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_expenses.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_expenses.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

comment on table public.ops_expenses is
  'Charges et dépenses opérationnelles par tenant — export compta et tableau de bord.';

-- ---------------------------------------------------------------------------
-- Stock numérique + seuil (complète stock_status)
-- ---------------------------------------------------------------------------
alter table public.tools add column if not exists stock_units integer;
alter table public.tools add column if not exists stock_minimum integer;

update public.tools set stock_units = 1 where stock_units is null;
update public.tools set stock_minimum = 1 where stock_minimum is null;

alter table public.tools alter column stock_units set default 1;
alter table public.tools alter column stock_minimum set default 1;
alter table public.tools alter column stock_units set not null;
alter table public.tools alter column stock_minimum set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tools_stock_units_nonneg'
  ) then
    alter table public.tools add constraint tools_stock_units_nonneg check (stock_units >= 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tools_stock_minimum_nonneg'
  ) then
    alter table public.tools add constraint tools_stock_minimum_nonneg check (stock_minimum >= 0);
  end if;
end $$;
