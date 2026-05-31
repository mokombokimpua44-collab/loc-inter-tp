-- Align ai_platform with Prisma : suppression des utilisateurs locaux (auth = Supabase)
-- + rôle partner_user + table projects

DO $e$ BEGIN
  ALTER TYPE "ai_platform"."Role" ADD VALUE 'partner_user';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $e$;

DROP TABLE IF EXISTS "ai_platform"."users" CASCADE;

CREATE TABLE IF NOT EXISTS "ai_platform"."projects" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "projects_tenant_id_idx" ON "ai_platform"."projects"("tenant_id");
CREATE INDEX IF NOT EXISTS "projects_tenant_id_status_idx" ON "ai_platform"."projects"("tenant_id", "status");

ALTER TABLE "ai_platform"."projects" ADD CONSTRAINT "projects_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."projects" ADD CONSTRAINT "projects_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Align ai_platform with Prisma : suppression des utilisateurs locaux (auth = Supabase)
-- + rôle partner_user + table projects

DO $e$ BEGIN
  ALTER TYPE "ai_platform"."Role" ADD VALUE 'partner_user';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $e$;

DROP TABLE IF EXISTS "ai_platform"."users" CASCADE;

CREATE TABLE IF NOT EXISTS "ai_platform"."projects" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "client_id" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "projects_tenant_id_idx" ON "ai_platform"."projects"("tenant_id");
CREATE INDEX IF NOT EXISTS "projects_tenant_id_status_idx" ON "ai_platform"."projects"("tenant_id", "status");

ALTER TABLE "ai_platform"."projects" ADD CONSTRAINT "projects_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "ai_platform"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_platform"."projects" ADD CONSTRAINT "projects_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "ai_platform"."clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
