import { LOCALES } from "@learning-routes/core/locales";
import { paths, routeRef } from "@learning-routes/core/paths";
import { storefrontHeaders } from "../../storefront/cache";
import { publicReads } from "../../storefront/public-reads.server";
import { sitemapXml } from "../../storefront/sitemap-xml";
import type { Route } from "./+types/sitemap";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { origin } = new URL(request.url);
  // Every page lives on the app's host now (Platform STEP 25): the landing and the catalog in each
  // language, and every route listed in the catalog at its own address.
  const routes = await publicReads(context, (reads) => reads.routesToStart());
  const pages = LOCALES.flatMap((locale) => [
    `/${locale}`,
    paths.catalog(locale),
    ...routes.map((route) => paths.route(locale, routeRef(route.spaceSlug, route.slug))),
  ]);
  return sitemapResponse(sitemapXml(pages.map((path) => `${origin}${path}`)), ["catalog"]);
}

function sitemapResponse(xml: string, tags: string[]) {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", ...storefrontHeaders(tags) },
  });
}
