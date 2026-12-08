-- New accounts start in USD (ADR-038). Existing accounts keep the MKD they already have.
ALTER TABLE "users" ALTER COLUMN "base_currency" SET DEFAULT 'USD';
