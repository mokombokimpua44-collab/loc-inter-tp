-- Journal des décisions / actions de l’assistant IA (insertion côté serveur uniquement, service role).

create table if not exists public.assistant_chat_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  correlation_id text not null,
  event_type text not null check (event_type in (
    'session_start',
    'tool_invocation',
    'tool_result',
    'model_decision',
    'escalation',
    'error'
  )),
  summary text not null,
  metadata jsonb not null default '{}',
  requester_hash text,
  created_at timestamptz not null default now()
);

create index if not exists assistant_chat_logs_tenant_created_idx
  on public.assistant_chat_logs (tenant_id, created_at desc);

comment on table public.assistant_chat_logs is
  'Audit interne assistant LOC INTER TP — pas d’accès public (RLS, service role en écriture).';

alter table public.assistant_chat_logs enable row level security;

-- Aucune policy SELECT/INSERT pour les rôles anon/auth — réservé au service role (bypass RLS).
