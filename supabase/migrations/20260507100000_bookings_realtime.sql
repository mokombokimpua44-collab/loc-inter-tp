-- PROMPT 3 — planning dispo temps réel (table bookings + Realtime)

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.tools (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  status text not null
    check (status in ('pending', 'confirmed', 'blocked')),
  client_id uuid references public.profiles (id) on delete set null,
  reservation_id uuid references public.reservations (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint bookings_dates check (end_date >= start_date)
);

create index if not exists bookings_tool_idx on public.bookings (tool_id);
create index if not exists bookings_tenant_idx on public.bookings (tenant_id);
create index if not exists bookings_reservation_idx on public.bookings (reservation_id);

create unique index if not exists bookings_reservation_uidx
  on public.bookings (reservation_id)
  where reservation_id is not null;

alter publication supabase_realtime add table public.bookings;

alter table public.bookings enable row level security;

drop policy if exists "bookings_select" on public.bookings;
create policy "bookings_select" on public.bookings
  for select using (
    exists (
      select 1
      from public.tools t
      join public.tenants x on x.id = t.tenant_id
      where t.id = bookings.tool_id
        and (
          (x.allow_public_catalog = true and t.is_published = true)
          or t.owner_id = auth.uid()
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id and m.user_id = auth.uid()
          )
          or exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

drop policy if exists "bookings_insert_pending" on public.bookings;
create policy "bookings_insert_pending" on public.bookings
  for insert with check (
    status = 'pending'
    and reservation_id is not null
    and client_id = auth.uid()
    and exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and r.client_id = auth.uid()
        and r.tool_id = bookings.tool_id
        and r.tenant_id = bookings.tenant_id
    )
  );

drop policy if exists "bookings_insert_blocked" on public.bookings;
create policy "bookings_insert_blocked" on public.bookings
  for insert with check (
    status = 'blocked'
    and reservation_id is null
    and client_id is null
    and exists (
      select 1 from public.tools t
      where t.id = tool_id
        and (
          t.owner_id = auth.uid()
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id
              and m.user_id = auth.uid()
              and m.role in ('owner', 'admin', 'staff', 'loueur')
          )
          or exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

drop policy if exists "bookings_delete_blocked" on public.bookings;
create policy "bookings_delete_blocked" on public.bookings
  for delete using (
    status = 'blocked'
    and exists (
      select 1 from public.tools t
      where t.id = tool_id
        and (
          t.owner_id = auth.uid()
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = t.tenant_id
              and m.user_id = auth.uid()
              and m.role in ('owner', 'admin', 'staff', 'loueur')
          )
          or exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

-- Données existantes
insert into public.bookings (
  tool_id,
  tenant_id,
  start_date,
  end_date,
  status,
  client_id,
  reservation_id
)
select
  r.tool_id,
  r.tenant_id,
  r.start_date,
  r.end_date,
  case
    when r.status = 'pending' then 'pending'::text
    else 'confirmed'::text
  end,
  r.client_id,
  r.id
from public.reservations r
where not exists (
  select 1 from public.bookings b where b.reservation_id = r.id
);
