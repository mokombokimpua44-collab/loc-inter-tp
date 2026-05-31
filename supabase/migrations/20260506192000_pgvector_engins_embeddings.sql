-- LOC INTER TP — pgvector : embeddings engins + recherche sémantique.

-- Extension pgvector (Supabase)
create extension if not exists vector;

-- Table embeddings (1 ligne par engin)
create table if not exists public.engins_embeddings (
  id uuid primary key references public.engins (id) on delete cascade,
  embedding vector(1536) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now (),
  updated_at timestamptz not null default now ()
);

comment on table public.engins_embeddings is
  'LOC INTER TP — embeddings vecteur (1536) des engins + métadonnées JSON.';

-- Index HNSW pour accélérer les requêtes cosine.
-- Remarque : nécessite une version de pgvector avec support HNSW.
create index if not exists engins_embeddings_hnsw_cosine_idx
  on public.engins_embeddings
  using hnsw (embedding vector_cosine_ops);

-- Fonction de matching (cosine similarity) : retourne des champs métier via join `engins`.
-- similarity = 1 - distance_cosine
create or replace function public.match_annonces (
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  type text,
  ville text,
  prix_jour numeric,
  tel text,
  similarity float
)
language sql
stable
as $$
  select
    ee.id,
    e.type,
    e.ville,
    e.prix_jour,
    e.tel,
    (1 - (ee.embedding <=> query_embedding))::float as similarity
  from public.engins_embeddings ee
  join public.engins e
    on e.id = ee.id
  where (1 - (ee.embedding <=> query_embedding)) > match_threshold
  order by (ee.embedding <=> query_embedding) asc
  limit greatest(match_count, 1);
$$;

comment on function public.match_annonces (vector, float, int) is
  'Recherche sémantique sur engins_embeddings (cosine).';

-- Permissions (dev : RLS désactivée globalement sur tables principales dans ce repo)
alter table public.engins_embeddings disable row level security;
grant select, insert, update, delete on table public.engins_embeddings to authenticated, service_role;
grant select on table public.engins_embeddings to anon;

grant execute on function public.match_annonces (vector, float, int) to anon, authenticated, service_role;

