-- LOC INTER TP — Documents BTP (DCE/CCTP/DOE/contrats) + chunks + recherche.

create extension if not exists pg_trgm;
create extension if not exists vector;

-- ---------------------------------------------------------------------------
-- 1) Documents (stockage logique; le binaire peut vivre en Storage)
-- ---------------------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  context_type text,
  context_id uuid,
  title text not null,
  doc_type text not null default 'other' check (doc_type in ('dce','cctp','doe','contrat','email','note','other')),
  source text,
  content_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists documents_owner_created_idx
  on public.documents (owner_id, created_at desc);
create index if not exists documents_title_trgm_idx
  on public.documents using gin (title gin_trgm_ops);

alter table public.documents disable row level security;
grant select, insert, update, delete on table public.documents to authenticated, service_role;
grant select on table public.documents to anon;

-- ---------------------------------------------------------------------------
-- 2) Chunks (pour recherche sémantique / citations)
-- ---------------------------------------------------------------------------
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index int not null,
  content text not null,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create index if not exists document_chunks_doc_idx
  on public.document_chunks (document_id, chunk_index);

-- Index vector (optionnel) : ivfflat nécessite ANALYZE + param tuning; MVP: on le crée mais sans l'imposer.
do $$
begin
  if not exists (
    select 1 from pg_indexes where schemaname='public' and indexname='document_chunks_embedding_ivfflat'
  ) then
    execute 'create index document_chunks_embedding_ivfflat on public.document_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100)';
  end if;
exception when others then
  -- si ivfflat indisponible ou vector absent, on ignore (MVP)
  null;
end $$;

alter table public.document_chunks disable row level security;
grant select, insert, update, delete on table public.document_chunks to authenticated, service_role;
grant select on table public.document_chunks to anon;

-- Realtime (optionnel)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'documents'
  ) then
    alter publication supabase_realtime add table public.documents;
  end if;
end $$;

