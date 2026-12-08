-- Forwarded bill emails waiting for the person to confirm them (see docs on the email inbox).
ALTER TABLE "users" ADD COLUMN "inbox_token" TEXT;
CREATE UNIQUE INDEX "users_inbox_token_key" ON "users"("inbox_token");

CREATE TYPE "inbound_email_status" AS ENUM ('pending', 'applied', 'ignored');

CREATE TABLE "inbound_emails" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "from_address" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "inbound_email_status" NOT NULL DEFAULT 'pending',
    "kind" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "amount_minor" BIGINT,
    "due_date" DATE,
    "paid_on" DATE,
    "reference" TEXT,
    "customer_ref" TEXT,
    "has_interest" BOOLEAN NOT NULL DEFAULT false,
    "paid_items" JSONB NOT NULL DEFAULT '[]',
    "obligation_id" UUID,

    CONSTRAINT "inbound_emails_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "inbound_emails_user_id_status_received_at_idx" ON "inbound_emails"("user_id", "status", "received_at" DESC);
CREATE INDEX "inbound_emails_user_id_sender_customer_ref_idx" ON "inbound_emails"("user_id", "sender", "customer_ref");

ALTER TABLE "inbound_emails" ADD CONSTRAINT "inbound_emails_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inbound_emails" ADD CONSTRAINT "inbound_emails_kind_check" CHECK ("kind" IN ('invoice', 'payment', 'unknown'));
ALTER TABLE "inbound_emails" ADD CONSTRAINT "inbound_emails_amount_check" CHECK ("amount_minor" IS NULL OR "amount_minor" > 0);

-- Block Supabase's public data API (see 20261107230000_enable_rls).
ALTER TABLE "inbound_emails" ENABLE ROW LEVEL SECURITY;
