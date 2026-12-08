-- merchant_rules was created without Row Level Security, so Supabase's public data API could reach it.
-- Every table must have it on (enforced by src/prisma/rls.e2e.spec.ts).
ALTER TABLE "merchant_rules" ENABLE ROW LEVEL SECURITY;
