-- Schéma squelette BTP (`btp_skeleton`) — copie alignée avec supabase/migrations/20260513141000_btp_skeleton_prisma_domain.sql
CREATE SCHEMA IF NOT EXISTS btp_skeleton;

CREATE TABLE IF NOT EXISTS "btp_skeleton"."btp_enterprises" (
    "id" TEXT NOT NULL,
    "siret" TEXT NOT NULL,
    "legal_name" TEXT NOT NULL,
    "zones" JSONB NOT NULL DEFAULT '[]',
    "certifications" JSONB NOT NULL DEFAULT '[]',
    "tenant_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "btp_enterprises_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "btp_enterprises_siret_key" ON "btp_skeleton"."btp_enterprises"("siret");
CREATE INDEX IF NOT EXISTS "btp_enterprises_tenant_id_idx" ON "btp_skeleton"."btp_enterprises"("tenant_id");

DO $f$ BEGIN
  ALTER TABLE "btp_skeleton"."btp_enterprises"
    ADD CONSTRAINT "btp_enterprises_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $f$;

CREATE TABLE IF NOT EXISTS "btp_skeleton"."rental_equipment" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "agency" TEXT,
    "price_day" DECIMAL(12,2),
    "stock_units" INTEGER NOT NULL DEFAULT 0,
    "stock_status" TEXT NOT NULL DEFAULT 'available',
    "enterprise_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rental_equipment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "rental_equipment_enterprise_id_idx" ON "btp_skeleton"."rental_equipment"("enterprise_id");
CREATE INDEX IF NOT EXISTS "rental_equipment_category_idx" ON "btp_skeleton"."rental_equipment"("category");

DO $f$ BEGIN
  ALTER TABLE "btp_skeleton"."rental_equipment"
    ADD CONSTRAINT "rental_equipment_enterprise_id_fkey"
    FOREIGN KEY ("enterprise_id") REFERENCES "btp_skeleton"."btp_enterprises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $f$;

CREATE TABLE IF NOT EXISTS "btp_skeleton"."public_tenders" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "reference" TEXT,
    "description" TEXT,
    "location" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "published_at" TIMESTAMP(3),
    "closes_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_tenders_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "public_tenders_status_idx" ON "btp_skeleton"."public_tenders"("status");

CREATE TABLE IF NOT EXISTS "btp_skeleton"."private_sites" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "location" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "enterprise_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "private_sites_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "private_sites_enterprise_id_idx" ON "btp_skeleton"."private_sites"("enterprise_id");

DO $f$ BEGIN
  ALTER TABLE "btp_skeleton"."private_sites"
    ADD CONSTRAINT "private_sites_enterprise_id_fkey"
    FOREIGN KEY ("enterprise_id") REFERENCES "btp_skeleton"."btp_enterprises"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $f$;

CREATE TABLE IF NOT EXISTS "btp_skeleton"."dashboard_snapshots" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "workspace_kind" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dashboard_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "dashboard_snapshots_slug_key" ON "btp_skeleton"."dashboard_snapshots"("slug");
CREATE INDEX IF NOT EXISTS "dashboard_snapshots_workspace_kind_idx" ON "btp_skeleton"."dashboard_snapshots"("workspace_kind");

CREATE TABLE IF NOT EXISTS "btp_skeleton"."skeleton_chat_conversations" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'web',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skeleton_chat_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "btp_skeleton"."skeleton_chat_messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "sender_role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skeleton_chat_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "skeleton_chat_messages_conversation_id_idx" ON "btp_skeleton"."skeleton_chat_messages"("conversation_id");

DO $f$ BEGIN
  ALTER TABLE "btp_skeleton"."skeleton_chat_messages"
    ADD CONSTRAINT "skeleton_chat_messages_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "btp_skeleton"."skeleton_chat_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $f$;
