# Platform STEP 26 · Payments with Polar

The owner's decision (16 December): learners pay through Polar, the merchant of record (it collects,
handles sales tax and VAT, and pays out). Build and test in Polar's sandbox; production is the same
code with a production token once the account is verified.

## What a learner can buy

| Product | Kind | Sandbox price | Opens |
| --- | --- | --- | --- |
| Learning Routes Plus, monthly | subscription | $12 / month | every route, and more tutor use, while active |
| Learning Routes Plus, yearly | subscription | $99 / year | the same, for a year |

Prices are the owner's to change; they live in Polar, and the app reads the product ids from config
(`POLAR_PLUS_*` vars), never a price literal. A paid route opens its first `routes.free_modules`
modules to everyone (at least one), read live through `app.route_sale`, so neither the price nor the
free part needs a new version. English Unlimited: modules 1 to 4 free, paid from module 5 (owner,
16 December).

Creators' own sales (owner, 16 December): Polar forbids marketplaces, so a creator sells through
their own Stripe Express account connected from Enseñar, once the platform's US Stripe exists. The
platform's commission is 13.33% of each sale. Creators pay for the tools they use (the assistant,
voice, images) at cost plus 60%. Neither is built in this STEP.

The owner's ruling (16 December): nothing is sold for good. Access is Plus, while it lasts. The
grant model keeps its route kind for later (a creator's own offer), but no product maps to it.
Later, not in this STEP: Plus revenue is shared among creators by learners' time in their routes,
after Polar's fee and the platform's cut.

## Rules

1. **No payment call inside a transaction** (lr-data-and-tenancy rule 14). Checkout: load the user,
   call Polar, answer the URL. Webhook: verify, then one transaction that records the event and the
   grant.
2. **Polar is the source of truth for money; `access_grants` is ours for access.** A grant is
   written only from a verified webhook (`order.paid`, `subscription.active`, `subscription.updated`,
   `subscription.canceled`, `subscription.revoked`, `order.refunded`), never from the return page.
   The return page waits for the grant and says so if it is late.
3. **Who paid is the session's user.** Checkout sends `external_customer_id` = the user's id; the
   webhook maps it back and refuses an event whose customer has no external id.
4. **Signed and once.** Webhooks are verified per Standard Webhooks (HMAC-SHA256 over
   `id.timestamp.body`, five-minute tolerance) with Web Crypto, no SDK, and each `webhook-id` is
   stored so a replay changes nothing.
5. **Tenancy.** `access_grants` has `user_id` (and `space_id`/`route_id` for a route grant). RLS: a
   user reads only their own grants; nobody writes them but the webhook path, which runs as a
   dedicated SECURITY DEFINER function, not as an open INSERT grant to `lr_app`.
6. **Access check in one place** (`core/access-grants.ts`): a module is open when the route is free,
   the module is inside the free part, the user holds an active route grant for it, or an active
   Plus grant. `lesson-view`, `route-map`, `player` and the tutor read it.
7. **Addresses** follow STEP 25: checkout returns to `/es/rutas/<route>/aprender?pagado=1`; the
   webhook lives at `/webhooks/polar`, outside `/api/*` (Polar sends no Origin), forwarded by the
   web Worker to the API Worker.

## Secrets

`POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET` on the API Worker, put from the owner's Keychain
(`lr-polar-sandbox`, later `lr-polar`) with `wrangler secret put`, never printed. `POLAR_SERVER` is
`sandbox` until the owner says otherwise.

## Order

1. Migration: `access_grants`, `polar_events`, the grant function, RLS, two-tenant tests.
2. Core: the access check, used by every reader of a locked module; tests.
3. API: `billing.checkout`, `billing.portal`, `/webhooks/polar`; tests with signed fixtures.
4. Web: the route page's price and buttons, the moment a locked module asks to pay, the return
   page, "Manage subscription" in the profile.
5. Register the webhook in the sandbox, buy with Polar's test card end to end, then deploy.
