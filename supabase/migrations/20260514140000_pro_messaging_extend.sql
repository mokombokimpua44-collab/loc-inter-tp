-- Extension messagerie pro : tenant, accusés sécurité, contre-offres
ALTER TABLE "btp_skeleton"."pro_messaging_threads"
  ADD COLUMN IF NOT EXISTS "tenant_id" TEXT NOT NULL DEFAULT 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

CREATE INDEX IF NOT EXISTS "pro_messaging_threads_tenant_id_idx"
  ON "btp_skeleton"."pro_messaging_threads"("tenant_id");

CREATE TABLE IF NOT EXISTS "btp_skeleton"."pro_messaging_safety_acks" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "acknowledged_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pro_messaging_safety_acks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "pro_messaging_safety_acks_thread_id_user_id_key"
  ON "btp_skeleton"."pro_messaging_safety_acks"("thread_id", "user_id");

CREATE INDEX IF NOT EXISTS "pro_messaging_safety_acks_user_id_idx"
  ON "btp_skeleton"."pro_messaging_safety_acks"("user_id");

ALTER TABLE "btp_skeleton"."pro_messaging_safety_acks"
  DROP CONSTRAINT IF EXISTS "pro_messaging_safety_acks_thread_id_fkey";

ALTER TABLE "btp_skeleton"."pro_messaging_safety_acks"
  ADD CONSTRAINT "pro_messaging_safety_acks_thread_id_fkey"
  FOREIGN KEY ("thread_id") REFERENCES "btp_skeleton"."pro_messaging_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "btp_skeleton"."commercial_offers"
  ADD COLUMN IF NOT EXISTS "parent_offer_id" TEXT;

ALTER TABLE "btp_skeleton"."commercial_offers"
  DROP CONSTRAINT IF EXISTS "commercial_offers_parent_offer_id_fkey";

ALTER TABLE "btp_skeleton"."commercial_offers"
  ADD CONSTRAINT "commercial_offers_parent_offer_id_fkey"
  FOREIGN KEY ("parent_offer_id") REFERENCES "btp_skeleton"."commercial_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
