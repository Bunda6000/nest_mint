-- The device time zone, so the daily coach note is for the person's own day.
ALTER TABLE "push_subscriptions" ADD COLUMN "time_zone" TEXT NOT NULL DEFAULT 'UTC';
