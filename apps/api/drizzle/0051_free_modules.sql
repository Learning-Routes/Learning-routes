ALTER TABLE "routes" ADD COLUMN "free_modules" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
-- Validated in 0052, outside this file's transaction, as 0032 and 0033 do.
ALTER TABLE "routes" ADD CONSTRAINT "routes_free_modules" CHECK ("routes"."free_modules" between 1 and 1000) NOT VALID;
