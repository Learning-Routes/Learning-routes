-- Test and preview hosts are addresses the platform keeps: tst.learningroutes.com already serves
-- a test page, so no space may take tst, test, dev or preview. The list is core's RESERVED_SLUGS,
-- as in 0032; catalog-fence.test.ts holds it. Validated in 0057.
-- squawk-ignore ban-drop-constraint
alter table spaces drop constraint spaces_slug_not_reserved;
--> statement-breakpoint
alter table spaces add constraint spaces_slug_not_reserved
  check (lower(slug) not in ('app', 'new', 'www', 'api', 'contenido', 'content', 'mail', 'email', 'send', 'tst', 'test', 'dev', 'preview', 'admin', 'assets', 'auth', 'billing', 'blog', 'cdn', 'docs', 'help', 'login', 'pay', 'staging', 'static', 'status', 'support')) not valid;
