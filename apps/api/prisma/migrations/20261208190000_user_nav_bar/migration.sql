-- The bottom-bar screens a user pinned, in their order. Empty means the default bar.
ALTER TABLE "users" ADD COLUMN "nav_bar" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
