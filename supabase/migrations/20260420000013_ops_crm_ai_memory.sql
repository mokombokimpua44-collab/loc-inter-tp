-- LOC INTER TP — Operational CRM, job sites, invoices, AI memory layers, actions & RBAC
-- Requires: tenants, profiles, auth.users, quotes

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- RBAC grants (explicit permission keys; evaluated in API + policies)
-- ---------------------------------------------------------------------------
create table if not exists public.rbac_grants (
  user_id uuid not null references auth.users (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  permission_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tenant_id, permission_key)
);

create index if not exists rbac_grants_tenant_idx on public.rbac_grants (tenant_id);

-- ---------------------------------------------------------------------------
-- Business clients (CRM — distinct from auth profiles)
-- ---------------------------------------------------------------------------
create table if not exists public.business_clients (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  company_name text,
  notes jsonb not null default '{}',
  portal_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists business_clients_tenant_idx on public.business_clients (tenant_id);
create index if not exists business_clients_email_idx on public.business_clients (tenant_id, email);

-- ---------------------------------------------------------------------------
-- Job sites / projects
-- ---------------------------------------------------------------------------
create table if not exists public.job_sites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  business_client_id uuid references public.business_clients (id) on delete set null,
  name text not null,
  address text,
  status text not null default 'planned'
    check (status in ('planned', 'active', 'delayed', 'paused', 'done', 'cancelled')),
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'urgent')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists job_sites_tenant_idx on public.job_sites (tenant_id);
create index if not exists job_sites_client_idx on public.job_sites (business_client_id);

-- ---------------------------------------------------------------------------
-- Invoices (operational; separate from reservation invoice paths)
-- ---------------------------------------------------------------------------
create table if not exists public.ops_invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  quote_id uuid references public.quotes (id) on delete set null,
  business_client_id uuid references public.business_clients (id) on delete set null,
  reference text not null,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  amount_ttc_cents integer not null default 0 check (amount_ttc_cents >= 0),
  due_date date,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, reference)
);

create index if not exists ops_invoices_tenant_idx on public.ops_invoices (tenant_id);

-- ---------------------------------------------------------------------------
-- Tasks & documents & planning
-- ---------------------------------------------------------------------------
create table if not exists public.ops_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  job_site_id uuid references public.job_sites (id) on delete set null,
  title text not null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'blocked', 'done', 'cancelled')),
  assignee_profile_id uuid references public.profiles (id) on delete set null,
  due_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ops_tasks_tenant_idx on public.ops_tasks (tenant_id);

create table if not exists public.ops_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  title text not null,
  storage_path text,
  doc_type text not null default 'file'
    check (doc_type in ('contract', 'photo', 'invoice_pdf', 'quote_pdf', 'other')),
  related_table text,
  related_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists ops_documents_tenant_idx on public.ops_documents (tenant_id);

create table if not exists public.planner_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  job_site_id uuid references public.job_sites (id) on delete set null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists planner_events_tenant_idx on public.planner_events (tenant_id);

-- ---------------------------------------------------------------------------
-- AI conversations & messages (session + admin + contextual modes)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mode text not null default 'client'
    check (mode in ('client', 'admin', 'context')),
  business_client_id uuid references public.business_clients (id) on delete set null,
  external_session_key text,
  created_by uuid references auth.users (id) on delete set null,
  trace_base text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_conversations_tenant_idx on public.ai_conversations (tenant_id);
create index if not exists ai_conversations_session_idx on public.ai_conversations (tenant_id, external_session_key);

create table if not exists public.ai_conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_conversation_messages_conv_idx
  on public.ai_conversation_messages (conversation_id, created_at);

create table if not exists public.conversation_summaries (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  version int not null default 1,
  summary_text text not null,
  goals jsonb not null default '[]',
  pending jsonb not null default '[]',
  key_facts jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (conversation_id, version)
);

-- ---------------------------------------------------------------------------
-- Long-term / episodic client memory + audit
-- ---------------------------------------------------------------------------
create table if not exists public.client_memory_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  business_client_id uuid not null references public.business_clients (id) on delete cascade,
  scope text not null
    check (scope in ('long_term', 'episodic', 'session_snapshot')),
  content text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  superseded_at timestamptz
);

create index if not exists client_memory_items_tenant_client_idx
  on public.client_memory_items (tenant_id, business_client_id);

create table if not exists public.memory_audit_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  action text not null,
  memory_item_id uuid references public.client_memory_items (id) on delete set null,
  conversation_id uuid references public.ai_conversations (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  trace_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists memory_audit_events_tenant_idx on public.memory_audit_events (tenant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Procedural / policy memory (versioned JSON; audit via metadata + migrations)
-- ---------------------------------------------------------------------------
create table if not exists public.policy_rules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  version int not null,
  rules jsonb not null default '{}',
  effective_from timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (tenant_id, version)
);

-- ---------------------------------------------------------------------------
-- AI actions & approvals
-- ---------------------------------------------------------------------------
create table if not exists public.ai_action_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  tool_name text not null,
  payload jsonb not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'completed', 'cancelled')),
  requested_by uuid references auth.users (id) on delete set null,
  business_client_id uuid references public.business_clients (id) on delete set null,
  correlation_id text,
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_action_requests_tenant_idx on public.ai_action_requests (tenant_id, created_at desc);

create table if not exists public.ai_action_approvals (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.ai_action_requests (id) on delete cascade,
  approver_id uuid references auth.users (id) on delete set null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  comment text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (action_id)
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.rbac_grants enable row level security;
alter table public.business_clients enable row level security;
alter table public.job_sites enable row level security;
alter table public.ops_invoices enable row level security;
alter table public.ops_tasks enable row level security;
alter table public.ops_documents enable row level security;
alter table public.planner_events enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_conversation_messages enable row level security;
alter table public.conversation_summaries enable row level security;
alter table public.client_memory_items enable row level security;
alter table public.memory_audit_events enable row level security;
alter table public.policy_rules enable row level security;
alter table public.ai_action_requests enable row level security;
alter table public.ai_action_approvals enable row level security;

-- Staff: tenant membership owner/admin/staff OR global admin profile
-- Client portal: optional portal_user_id match

drop policy if exists "rbac_grants_select" on public.rbac_grants;
create policy "rbac_grants_select" on public.rbac_grants
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = rbac_grants.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "rbac_grants_write" on public.rbac_grants;
create policy "rbac_grants_write" on public.rbac_grants
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = rbac_grants.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = rbac_grants.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Generic tenant staff predicate reused inline for business tables
drop policy if exists "business_clients_select" on public.business_clients;
create policy "business_clients_select" on public.business_clients
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = business_clients.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or portal_user_id = auth.uid()
  );

drop policy if exists "business_clients_write" on public.business_clients;
create policy "business_clients_write" on public.business_clients
  for insert with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = business_clients.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "business_clients_update" on public.business_clients;
create policy "business_clients_update" on public.business_clients
  for update using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = business_clients.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "business_clients_delete" on public.business_clients;
create policy "business_clients_delete" on public.business_clients
  for delete using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = business_clients.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- job_sites
drop policy if exists "job_sites_select" on public.job_sites;
create policy "job_sites_select" on public.job_sites
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = job_sites.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "job_sites_write" on public.job_sites;
create policy "job_sites_write" on public.job_sites
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = job_sites.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = job_sites.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- ops_invoices
drop policy if exists "ops_invoices_select" on public.ops_invoices;
create policy "ops_invoices_select" on public.ops_invoices
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_invoices.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "ops_invoices_write" on public.ops_invoices;
create policy "ops_invoices_write" on public.ops_invoices
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_invoices.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_invoices.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- ops_tasks, ops_documents, planner_events — staff only
drop policy if exists "ops_tasks_all" on public.ops_tasks;
create policy "ops_tasks_all" on public.ops_tasks
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_tasks.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_tasks.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "ops_documents_all" on public.ops_documents;
create policy "ops_documents_all" on public.ops_documents
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_documents.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ops_documents.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "planner_events_all" on public.planner_events;
create policy "planner_events_all" on public.planner_events
  for all using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = planner_events.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = planner_events.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- AI tables: staff read; writes primarily via service role from API
drop policy if exists "ai_conversations_select" on public.ai_conversations;
create policy "ai_conversations_select" on public.ai_conversations
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ai_conversations.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or created_by = auth.uid()
  );

drop policy if exists "ai_conversation_messages_select" on public.ai_conversation_messages;
create policy "ai_conversation_messages_select" on public.ai_conversation_messages
  for select using (
    exists (
      select 1 from public.ai_conversations c
      join public.tenant_memberships m on m.tenant_id = c.tenant_id
      where c.id = ai_conversation_messages.conversation_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "conversation_summaries_select" on public.conversation_summaries;
create policy "conversation_summaries_select" on public.conversation_summaries
  for select using (
    exists (
      select 1 from public.ai_conversations c
      join public.tenant_memberships m on m.tenant_id = c.tenant_id
      where c.id = conversation_summaries.conversation_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "client_memory_items_select" on public.client_memory_items;
create policy "client_memory_items_select" on public.client_memory_items
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = client_memory_items.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "memory_audit_select" on public.memory_audit_events;
create policy "memory_audit_select" on public.memory_audit_events
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = memory_audit_events.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "policy_rules_select" on public.policy_rules;
create policy "policy_rules_select" on public.policy_rules
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = policy_rules.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "ai_action_requests_select" on public.ai_action_requests;
create policy "ai_action_requests_select" on public.ai_action_requests
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = ai_action_requests.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or requested_by = auth.uid()
  );

drop policy if exists "ai_action_approvals_select" on public.ai_action_approvals;
create policy "ai_action_approvals_select" on public.ai_action_approvals
  for select using (
    exists (
      select 1 from public.ai_action_requests r
      join public.tenant_memberships m on m.tenant_id = r.tenant_id
      where r.id = ai_action_approvals.action_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

comment on table public.client_memory_items is
  'Mémoire long terme / épisodique par client — isolation stricte tenant + business_client.';
comment on table public.policy_rules is
  'Mémoire procédurale versionnée (règles métier, garde-fous) — auditée via migrations et API.';

-- Seed procedural memory v1 for LOC INTER TP (idempotent)
insert into public.policy_rules (tenant_id, version, rules)
select
  id,
  1,
  '{"failClosed":true,"sensitiveToolsRequireApproval":true,"approvalTools":["send_quote_final","delete_record","billing_confirm","permission_change"]}'::jsonb
from public.tenants
where slug = 'loc-inter-tp'
on conflict (tenant_id, version) do nothing;
