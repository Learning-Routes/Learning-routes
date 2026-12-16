-- lr_app may ask how a published route is sold (Platform STEP 26). Safe to run again: the
-- database runbook re-runs it after a restore, right after 0013. test/db/grants.test.ts holds it.
grant execute on function app.route_sale(uuid) to lr_app;
