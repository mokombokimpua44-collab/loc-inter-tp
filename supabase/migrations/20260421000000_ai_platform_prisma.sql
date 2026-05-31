-- Schéma Prisma LOC INTER TP (ai_platform) — distinct de public.* Supabase
-- Appliquer sur la même instance Postgres que Supabase (DATABASE_URL côté Prisma).

CREATE SCHEMA IF NOT EXISTS ai_platform;

CREATE TYPE "ai_platform"."Role" AS ENUM ('super_admin', 'internal_admin', 'operator', 'support', 'client_user', 'readonly');
CREATE TYPE "ai_platform"."Channel" AS ENUM ('client', 'admin', 'web', 'browser');
CREATE TYPE "ai_platform"."ConversationStatus" AS ENUM ('active', 'archived', 'closed');
CREATE TYPE "ai_platform"."SenderRole" AS ENUM ('user', 'assistant', 'system', 'agent');
CREATE TYPE "ai_platform"."MemoryType" AS ENUM ('session', 'summary', 'long_term', 'policy');
CREATE TYPE "ai_platform"."AiActionStatus" AS ENUM ('pending', 'needs_approval', 'approved', 'executed', 'failed', 'blocked');
CREATE TYPE "ai_platform"."ActorType" AS ENUM ('user', 'ai', 'system');
CREATE TYPE "ai_platform"."QuoteStatus" AS ENUM ('draft', 'sent', 'accepted', 'rejected', 'expired');
CREATE TYPE "ai_platform"."InvoiceStatus" AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');

CREATE TABLE "ai_platform"."tenants" (
    "id" TEXT NOT NULL,
    "external_id" TEXT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."users" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "ai_platform"."Role" NOT NULL,
    "password_hash" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."clients" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "company" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."conversations" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "channel" "ai_platform"."Channel" NOT NULL,
    "status" "ai_platform"."ConversationStatus" NOT NULL DEFAULT 'active',
    "title" TEXT,
    "summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."conversation_messages" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "sender_role" "ai_platform"."SenderRole" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."memory_items" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "memory_type" "ai_platform"."MemoryType" NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "source_conversation_id" TEXT,
    "confidence" DECIMAL(4,3) NOT NULL DEFAULT 1.0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "memory_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."ai_actions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "conversation_id" TEXT,
    "client_id" TEXT,
    "action_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" "ai_platform"."AiActionStatus" NOT NULL DEFAULT 'pending',
    "requires_approval" BOOLEAN NOT NULL DEFAULT false,
    "result" JSONB,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_actions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."action_approvals" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "ai_action_id" TEXT NOT NULL,
    "approved_by" TEXT,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "action_approvals_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."audit_logs" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "actor_id" TEXT,
    "actor_type" "ai_platform"."ActorType" NOT NULL,
    "event_type" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."tasks" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'todo',
    "due_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."quotes" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "status" "ai_platform"."QuoteStatus" NOT NULL DEFAULT 'draft',
    "amount" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "content" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."invoices" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "status" "ai_platform"."InvoiceStatus" NOT NULL DEFAULT 'draft',
    "amount" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "content" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_platform"."documents" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "tenants_external_id_key" ON "ai_platform"."tenants"("external_id");
CREATE UNIQUE INDEX "tenants_slug_key" ON "ai_platform"."tenants"("slug");
CREATE INDEX "users_tenant_id_idx" ON "ai_platform"."users"("tenant_id");
CREATE INDEX "users_email_idx" ON "ai_platform"."users"("email");
CREATE UNIQUE INDEX "users_tenant_id_email_key" ON "ai_platform"."users"("tenant_id", "email");
CREATE INDEX "clients_tenant_id_idx" ON "ai_platform"."clients"("tenant_id");
CREATE INDEX "clients_tenant_id_email_idx" ON "ai_platform"."clients"("tenant_id", "email");
CREATE INDEX "conversations_tenant_id_idx" ON "ai_platform"."conversations"("tenant_id");
CREATE INDEX "conversations_tenant_id_client_id_idx" ON "ai_platform"."conversations"("tenant_id", "client_id");
CREATE INDEX "conversations_tenant_id_status_idx" ON "ai_platform"."conversations"("tenant_id", "status");
CREATE INDEX "conversation_messages_tenant_id_idx" ON "ai_platform"."conversation_messages"("tenant_id");
CREATE INDEX "conversation_messages_conversation_id_idx" ON "ai_platform"."conversation_messages"("conversation_id");
CREATE INDEX "conversation_messages_tenant_id_conversation_id_idx" ON "ai_platform"."conversation_messages"("tenant_id", "conversation_id");
CREATE INDEX "memory_items_tenant_id_idx" ON "ai_platform"."memory_items"("tenant_id");
CREATE INDEX "memory_items_tenant_id_client_id_idx" ON "ai_platform"."memory_items"("tenant_id", "client_id");
CREATE INDEX "memory_items_tenant_id_memory_type_idx" ON "ai_platform"."memory_items"("tenant_id", "memory_type");
CREATE INDEX "memory_items_tenant_id_key_idx" ON "ai_platform"."memory_items"("tenant_id", "key");
CREATE INDEX "ai_actions_tenant_id_idx" ON "ai_platform"."ai_actions"("tenant_id");
CREATE INDEX "ai_actions_tenant_id_status_idx" ON "ai_platform"."ai_actions"("tenant_id", "status");
CREATE INDEX "ai_actions_conversation_id_idx" ON "ai_platform"."ai_actions"("conversation_id");
CREATE INDEX "action_approvals_tenant_id_idx" ON "ai_platform"."action_approvals"("tenant_id");
CREATE INDEX "action_approvals_ai_action_id_idx" ON "ai_platform"."action_approvals"("ai_action_id");
CREATE INDEX "audit_logs_tenant_id_idx" ON "ai_platform"."audit_logs"("tenant_id");
CREATE INDEX "audit_logs_tenant_id_created_at_idx" ON "ai_platform"."audit_logs"("tenant_id", "created_at");
CREATE INDEX "audit_logs_event_type_idx" ON "ai_platform"."audit_logs"("event_type");
CREATE INDEX "tasks_tenant_id_idx" ON "ai_platform"."tasks"("tenant_id");
CREATE INDEX "tasks_tenant_id_status_idx" ON "ai_platform"."tasks"("tenant_id", "status");
CREATE INDEX "quotes_tenant_id_idx" ON "ai_platform"."quotes"("tenant_id");
CREATE INDEX "quotes_tenant_id_status_idx" ON "ai_platform"."quotes"("tenant_id", "status");
CREATE INDEX "invoices_tenant_id_idx" ON "ai_platform"."invoices"("tenant_id");
CREATE INDEX "invoices_tenant_id_status_idx" ON "ai_platform"."invoices"("tenant_id", "status");
CREATE INDEX "documents_tenant_id_idx" ON "ai_platform"."documents"("tenant_id");
CREATE INDEX "documents_tenant_id_client_id_idx" ON "ai_platform"."documents"("tenant_id", "client_id");

ALTER TABLE "ai_platform"."users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."clients" ADD CONSTRAINT "clients_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."conversations" ADD CONSTRAINT "conversations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."conversations" ADD CONSTRAINT "conversations_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."conversation_messages" ADD CONSTRAINT "conversation_messages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."conversation_messages" ADD CONSTRAINT "conversation_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_platform"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."memory_items" ADD CONSTRAINT "memory_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."memory_items" ADD CONSTRAINT "memory_items_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."memory_items" ADD CONSTRAINT "memory_items_source_conversation_id_fkey" FOREIGN KEY ("source_conversation_id") REFERENCES "ai_platform"."conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."ai_actions" ADD CONSTRAINT "ai_actions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."ai_actions" ADD CONSTRAINT "ai_actions_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_platform"."conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."ai_actions" ADD CONSTRAINT "ai_actions_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."action_approvals" ADD CONSTRAINT "action_approvals_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."action_approvals" ADD CONSTRAINT "action_approvals_ai_action_id_fkey" FOREIGN KEY ("ai_action_id") REFERENCES "ai_platform"."ai_actions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."audit_logs" ADD CONSTRAINT "audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."tasks" ADD CONSTRAINT "tasks_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."tasks" ADD CONSTRAINT "tasks_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."quotes" ADD CONSTRAINT "quotes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."quotes" ADD CONSTRAINT "quotes_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."invoices" ADD CONSTRAINT "invoices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."invoices" ADD CONSTRAINT "invoices_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."documents" ADD CONSTRAINT "documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."documents" ADD CONSTRAINT "documents_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Lier au tenant Supabase LOC INTER TP (UUID historique)
INSERT INTO ai_platform.tenants (id, external_id, name, slug, updated_at)
VALUES (
  'tenant_locintertp_ai',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'LOC INTER TP',
  'loc-inter-tp',
  now()
)
ON CONFLICT (slug) DO NOTHING;
