-- LOC INTER TP — Devis auto (projets) + dashboard paiements + notifications messages.

-- ---------------------------------------------------------------------------
-- 1) Devis / Offres (sous-traitants) sur projets (AO/VIP, RFQ, etc.)
-- ---------------------------------------------------------------------------
create table if not exists public.project_quotes (
  id uuid primary key default gen_random_uuid(),
  project_type text not null check (project_type in ('appel_offre','rfq','custom')),
  project_id uuid,
  author_id uuid not null references auth.users(id) on delete cascade,
  title text,
  description text,
  lines jsonb not null default '[]'::jsonb,
  amount_eur numeric(12,2) not null default 0 check (amount_eur >= 0),
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','cancelled')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  accepted_at timestamptz
);

create index if not exists project_quotes_author_idx
  on public.project_quotes (author_id, created_at desc);
create index if not exists project_quotes_project_idx
  on public.project_quotes (project_type, project_id, created_at desc);

alter table public.project_quotes enable row level security;
create policy "project_quotes_select_own"
  on public.project_quotes for select
  using (auth.uid() = author_id);
create policy "project_quotes_insert_own"
  on public.project_quotes for insert
  with check (auth.uid() = author_id);
create policy "project_quotes_update_own"
  on public.project_quotes for update
  using (auth.uid() = author_id);

grant select, insert, update on table public.project_quotes to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Notifications automatiques : nouveau message nego_messages
-- ---------------------------------------------------------------------------
create or replace function public.notify_nego_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select (coalesce(e.user_id, e.published_by))::uuid
  into owner_id
  from public.engins e
  where e.id = new.annonce_id
  limit 1;

  if owner_id is not null and owner_id <> new.sender_id then
    insert into public.notifications (user_id, type, data)
    values (
      owner_id,
      'message',
      jsonb_build_object(
        'kind','nego',
        'annonce_id', new.annonce_id,
        'sender_id', new.sender_id,
        'text', left(coalesce(new.text,''), 240)
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists tr_notify_nego_message on public.nego_messages;
create trigger tr_notify_nego_message
after insert on public.nego_messages
for each row execute function public.notify_nego_message();

