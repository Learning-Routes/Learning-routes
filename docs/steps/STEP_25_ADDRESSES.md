# Platform STEP 25 · Addresses that make sense and are protected

The owner's rule (16 December): every address must make sense to a person and be protected.
Today they are mixed: a creator's route lives on its own subdomain
(`english-unlimited.learningroutes.com/ingles-desde-cero`), a learner's place carries an internal
id (`/mis-rutas/<uuid>/tema/3`), `/sign-in` sits in English beside `/inicio` in Spanish, and a
design page (`/studio/_design`) is public.

## The addresses

Everything on `learningroutes.com`, under the language, with that language's words
(`packages/core/src/paths.ts` is the one place they are built):

| Page | es | en |
| --- | --- | --- |
| Home | `/es` | `/en` |
| Catalog | `/es/rutas` | `/en/routes` |
| A route of Learning Routes' own | `/es/rutas/ingles-desde-cero` | `/en/routes/ingles-desde-cero` |
| A creator's page | `/es/rutas/julio` | `/en/routes/julio` |
| A creator's route | `/es/rutas/julio/fracciones` | `/en/routes/julio/fracciones` |
| The route's map | `…/aprender` | `…/learn` |
| A topic | `…/aprender/3` | `…/learn/3` |
| My routes | `/es/mis-rutas` | `/en/my-routes` |
| Sign in | `/es/entrar` | `/en/sign-in` |
| Teach | `/es/ensenar` | `/en/teach` |

Portuguese, French and Italian follow the same table with their words.

## The rules

1. **One namespace under the routes word.** The first segment after `rutas` is either a route of a
   platform space (English Unlimited today) or a creator's space. A creator's slug may not equal a
   platform route's slug, a route's slug may not be one of the path words in any language, and the
   database holds both rules, as it holds the reserved slugs.
2. **No internal id in an address.** A learner has one enrollment per route
   (`enrollments_user_id_route_id_key`), so `…/aprender/3` finds it from the session and the route.
   Nobody reaches another learner's place by changing a number.
3. **Protected.** The map and topics need a session and an enrollment; without a session they go
   to sign-in and come back; signed in but not enrolled, they go to the route page. Drafts are
   never public: a draft's practice stays under the creator's pages, and only for staff or the
   space's members.
4. **Nothing moved breaks.** Every old address answers 301 to its new one: creator subdomains,
   `/mis-rutas/<uuid>/…`, `/sign-in`, `/inicio`, `/creador`, `/explorar`. `/studio/_design` goes away.
5. **One host.** Creator subdomains stop serving pages; `app.learningroutes.com` stays reserved for
   giving addresses to those who teach, later.

## Order

1. `paths.ts` and its tests; every link in the web app built from it.
2. The new routes, the enrollment found by route, the protection checks, with tests.
3. The 301s, the sitemap and the canonical links; e2e over the old and new addresses.
4. Deploy, then check every old address in production.
