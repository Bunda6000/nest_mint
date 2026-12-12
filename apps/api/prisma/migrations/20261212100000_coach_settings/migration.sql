-- How many savings ideas the coach shows, and which categories it leaves out.
CREATE TABLE "coach_settings" (
    "user_id" UUID NOT NULL,
    "idea_level" TEXT NOT NULL DEFAULT 'balanced',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "idea_exclusions" (
    "user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "idea_exclusions_pkey" PRIMARY KEY ("user_id", "category_id")
);

ALTER TABLE "coach_settings" ADD CONSTRAINT "coach_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "coach_settings" ADD CONSTRAINT "coach_settings_idea_level_check" CHECK ("idea_level" IN ('fewer', 'balanced', 'more'));
ALTER TABLE "idea_exclusions" ADD CONSTRAINT "idea_exclusions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "idea_exclusions" ADD CONSTRAINT "idea_exclusions_category_id_user_id_fkey" FOREIGN KEY ("category_id", "user_id") REFERENCES "categories"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Block Supabase's public data API (see 20261107230000_enable_rls).
ALTER TABLE "coach_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "idea_exclusions" ENABLE ROW LEVEL SECURITY;
