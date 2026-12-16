-- lr_app's privileges on what was paid for (Platform STEP 26). Safe to run again: the database
-- runbook re-runs it after a restore, right after 0013. test/db/grants.test.ts holds the same set.
grant select on access_grants to lr_app;
--> statement-breakpoint
-- A verified webhook's event and grant, written only through this function.
grant execute on function app.record_polar_event(text, text, uuid, text, uuid, uuid, text, text, timestamptz) to lr_app;
