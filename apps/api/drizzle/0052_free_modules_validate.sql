-- 0051 added the check NOT VALID; this validates it, apart, so no write waits on the scan.
alter table routes validate constraint routes_free_modules;
