-- Pictures sent with feedback. They are opened from the emailed link by an unguessable token.
CREATE TABLE "feedback_attachments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "feedback_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_attachments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "feedback_attachments_token_key" ON "feedback_attachments"("token");
CREATE INDEX "feedback_attachments_feedback_id_idx" ON "feedback_attachments"("feedback_id");

ALTER TABLE "feedback_attachments" ADD CONSTRAINT "feedback_attachments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "feedback_attachments" ADD CONSTRAINT "feedback_attachments_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Block Supabase's public data API (see 20261107230000_enable_rls).
ALTER TABLE "feedback_attachments" ENABLE ROW LEVEL SECURITY;
