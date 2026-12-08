-- Senders whose bill emails are applied automatically (the person opted in).
CREATE TABLE "inbox_trusted_senders" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "from_address" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inbox_trusted_senders_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "inbox_trusted_senders_user_id_from_address_key" ON "inbox_trusted_senders"("user_id", "from_address");

ALTER TABLE "inbox_trusted_senders" ADD CONSTRAINT "inbox_trusted_senders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Block Supabase's public data API (see 20261107230000_enable_rls).
ALTER TABLE "inbox_trusted_senders" ENABLE ROW LEVEL SECURITY;
