-- The app's own host is lr.learningroutes.com since 18 Dec 2026, so no space may take lr. The list
-- is core's RESERVED_SLUGS, as in 0056; catalog-fence.test.ts holds it. Validated in 0059.
-- squawk-ignore ban-drop-constraint
alter table spaces drop constraint spaces_slug_not_reserved;
--> statement-breakpoint
alter table spaces add constraint spaces_slug_not_reserved
  check (lower(slug) not in ('app', 'new', 'www', 'api', 'contenido', 'content', 'mail', 'email', 'send', 'tst', 'lr', 'test', 'dev', 'preview', 'admin', 'assets', 'auth', 'billing', 'blog', 'cdn', 'docs', 'help', 'login', 'pay', 'staging', 'static', 'status', 'support')) not valid;
