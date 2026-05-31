-- LOC INTER TP — Chat de négociation (persisté + Realtime sécurisé via RLS).

create table if not exists public.nego_messages (
  id uuid primary key default gen_random_uuid (),
  annonce_id uuid not null references public.engins (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  budget_eur numeric(14, 2),
  created_at timestamptz not null default now ()
);

create index if not exists nego_messages_annonce_created_idx
  on public.nego_messages (annonce_id, created_at asc);

comment on table public.nego_messages is
  'LOC INTER TP — messages de négociation liés à une annonce engin (persistés).';

alter table public.nego_messages enable row level security;

-- Lecture : autoriser l’auteur du message OU le propriétaire de l’annonce.
create policy "nego_messages_select_participants"
  on public.nego_messages for select
  using (
    auth.uid () = sender_id
    or exists (
      select 1
      from public.engins e
      where e.id = annonce_id
        and coalesce(e.user_id, e.published_by) = auth.uid ()
    )
  );

-- Insert : autoriser l’utilisateur connecté (et uniquement en tant que sender_id).
create policy "nego_messages_insert_own"
  on public.nego_messages for insert
  with check (auth.uid () = sender_id);

grant select, insert on table public.nego_messages to authenticated;

-- Realtime
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'nego_messages'
  ) then
    alter publication supabase_realtime add table public.nego_messages;
  end if;
end $$;

