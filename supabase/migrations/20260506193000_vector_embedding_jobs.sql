-- LOC INTER TP — Jobs embeddings (pgvector) : enqueue via trigger, traitement via Edge Function.

create table if not exists public.embedding_jobs (
  id uuid primary key default gen_random_uuid (),
  engin_id uuid not null references public.engins (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'done', 'error')),
  attempts int not null default 0,
  last_error text,
  requested_at timestamptz not null default now (),
  processed_at timestamptz
);

create index if not exists embedding_jobs_status_requested_idx
  on public.embedding_jobs (status, requested_at asc);

create index if not exists embedding_jobs_engin_idx
  on public.embedding_jobs (engin_id, status);

comment on table public.embedding_jobs is
  'LOC INTER TP — file de jobs embeddings (traités par Edge Function).';

alter table public.embedding_jobs disable row level security;
grant select, insert, update, delete on table public.embedding_jobs to authenticated, service_role;
grant select on table public.embedding_jobs to anon;

-- Enqueue job à chaque création/modification d’un engin.
create or replace function public.enqueue_engin_embedding_job ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.embedding_jobs (engin_id, status, requested_at)
  values (new.id, 'pending', now());
  return new;
end;
$$;

drop trigger if exists engins_enqueue_embedding_job_trg on public.engins;

create trigger engins_enqueue_embedding_job_trg
after insert or update of type, ville, prix_jour, tel, gps, latitude, longitude, categorie on public.engins
for each row
execute function public.enqueue_engin_embedding_job ();

