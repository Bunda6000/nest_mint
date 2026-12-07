-- What the app learned about merchants from scanned bills and imported bank transactions.
CREATE TABLE "merchant_rules" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category_id" UUID,
    "hits" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merchant_rules_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "merchant_rules_user_id_key_key" ON "merchant_rules"("user_id", "key");

ALTER TABLE "merchant_rules" ADD CONSTRAINT "merchant_rules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "merchant_rules" ADD CONSTRAINT "merchant_rules_type_check" CHECK ("type" IN ('expense', 'income'));
ALTER TABLE "merchant_rules" ADD CONSTRAINT "merchant_rules_key_check" CHECK (char_length("key") BETWEEN 2 AND 80);
ALTER TABLE "merchant_rules" ADD CONSTRAINT "merchant_rules_category_check" CHECK (("type" = 'expense' AND "category_id" IS NOT NULL) OR ("type" = 'income' AND "category_id" IS NULL));
