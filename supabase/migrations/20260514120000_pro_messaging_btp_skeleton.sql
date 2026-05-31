-- Messagerie pro B2B (`btp_skeleton`) — distinct du chat IA (`ai_platform`)
CREATE TYPE "btp_skeleton"."ProOfferStatus" AS ENUM (
  'draft',
  'sent',
  'countered',
  'declined',
  'expired',
  'accepted',
  'devis_generated'
);

CREATE TYPE "btp_skeleton"."ProNotificationKind" AS ENUM (
  'new_message',
  'offer_sent',
  'offer_accepted',
  'offer_declined',
  'retention_reminder'
);

CREATE TABLE "btp_skeleton"."pro_messaging_threads" (
    "id" TEXT NOT NULL,
    "participant_a_id" TEXT NOT NULL,
    "participant_b_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "safety_banner_ack_at" TIMESTAMP(3),
    "retention_expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pro_messaging_threads_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pro_messaging_threads_participant_a_id_idx" ON "btp_skeleton"."pro_messaging_threads"("participant_a_id");
CREATE INDEX "pro_messaging_threads_participant_b_id_idx" ON "btp_skeleton"."pro_messaging_threads"("participant_b_id");
CREATE INDEX "pro_messaging_threads_retention_expires_at_idx" ON "btp_skeleton"."pro_messaging_threads"("retention_expires_at");

CREATE TABLE "btp_skeleton"."pro_messaging_messages" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "sender_party_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "retention_expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pro_messaging_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pro_messaging_messages_thread_id_idx" ON "btp_skeleton"."pro_messaging_messages"("thread_id");
CREATE INDEX "pro_messaging_messages_thread_id_created_at_idx" ON "btp_skeleton"."pro_messaging_messages"("thread_id", "created_at");
CREATE INDEX "pro_messaging_messages_retention_expires_at_idx" ON "btp_skeleton"."pro_messaging_messages"("retention_expires_at");

ALTER TABLE "btp_skeleton"."pro_messaging_messages"
  ADD CONSTRAINT "pro_messaging_messages_thread_id_fkey"
  FOREIGN KEY ("thread_id") REFERENCES "btp_skeleton"."pro_messaging_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "btp_skeleton"."commercial_offers" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "author_party_id" TEXT NOT NULL,
    "status" "btp_skeleton"."ProOfferStatus" NOT NULL DEFAULT 'draft',
    "amount_ttc_cents" INTEGER NOT NULL,
    "duration_days" INTEGER NOT NULL,
    "response_deadline_at" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "devis_quote_id" TEXT,
    "devis_share_token" TEXT,
    "template_code" TEXT,
    "payment_link_url" TEXT,
    "escrow_offered" BOOLEAN NOT NULL DEFAULT false,
    "retention_expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_offers_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "commercial_offers_thread_id_idx" ON "btp_skeleton"."commercial_offers"("thread_id");
CREATE INDEX "commercial_offers_thread_id_status_idx" ON "btp_skeleton"."commercial_offers"("thread_id", "status");
CREATE INDEX "commercial_offers_retention_expires_at_idx" ON "btp_skeleton"."commercial_offers"("retention_expires_at");

ALTER TABLE "btp_skeleton"."commercial_offers"
  ADD CONSTRAINT "commercial_offers_thread_id_fkey"
  FOREIGN KEY ("thread_id") REFERENCES "btp_skeleton"."pro_messaging_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "btp_skeleton"."pro_notifications" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "recipient_party_id" TEXT NOT NULL,
    "kind" "btp_skeleton"."ProNotificationKind" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "read_at" TIMESTAMP(3),
    "retention_expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pro_notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pro_notifications_recipient_party_id_read_at_idx" ON "btp_skeleton"."pro_notifications"("recipient_party_id", "read_at");
CREATE INDEX "pro_notifications_thread_id_idx" ON "btp_skeleton"."pro_notifications"("thread_id");
CREATE INDEX "pro_notifications_retention_expires_at_idx" ON "btp_skeleton"."pro_notifications"("retention_expires_at");

ALTER TABLE "btp_skeleton"."pro_notifications"
  ADD CONSTRAINT "pro_notifications_thread_id_fkey"
  FOREIGN KEY ("thread_id") REFERENCES "btp_skeleton"."pro_messaging_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
