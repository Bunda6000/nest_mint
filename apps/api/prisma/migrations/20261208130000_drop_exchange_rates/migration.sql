-- Each user has one currency and amounts are never converted (ADR-038), so rates and the unused
-- display currency are gone.
DROP TABLE "exchange_rates";
ALTER TABLE "users" DROP COLUMN "display_currency";
