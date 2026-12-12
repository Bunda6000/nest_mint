-- Ideas the person said "Not now" to, so they stay hidden on every device.
CREATE TABLE "idea_dismissals" (
    "user_id" UUID NOT NULL,
    "idea_id" TEXT NOT NULL,
    "dismissed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idea_dismissals_pkey" PRIMARY KEY ("user_id","idea_id")
);

ALTER TABLE "idea_dismissals" ADD CONSTRAINT "idea_dismissals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Block Supabase's public data API (see 20261107230000_enable_rls).
ALTER TABLE "idea_dismissals" ENABLE ROW LEVEL SECURITY;
