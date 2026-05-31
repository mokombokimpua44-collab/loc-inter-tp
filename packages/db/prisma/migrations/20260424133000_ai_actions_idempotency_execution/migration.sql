-- ai_platform.ai_actions: idempotency + executed_at

ALTER TABLE "ai_platform"."ai_actions"
  ADD COLUMN IF NOT EXISTS "idempotency_key" TEXT,
  ADD COLUMN IF NOT EXISTS "executed_at" TIMESTAMP(3);

-- Unique (tenant_id, idempotency_key) only when key is present
DO $e$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'ai_platform'
      AND indexname = 'ai_actions_tenant_id_idempotency_key_uidx'
  ) THEN
    CREATE UNIQUE INDEX "ai_actions_tenant_id_idempotency_key_uidx"
      ON "ai_platform"."ai_actions" ("tenant_id", "idempotency_key")
      WHERE "idempotency_key" IS NOT NULL;
  END IF;
END $e$;

