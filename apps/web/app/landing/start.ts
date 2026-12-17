import type { LocaleCode } from "@learning-routes/core/locales";
import { paths, routeRef } from "@learning-routes/core/paths";
import type { PublicRoute } from "@learning-routes/public-read/reads";
import { saleOf } from "../storefront/route-card";
import { inLocale } from "../storefront/words";
import type { LandingStart } from "./stage";

/** The route the hero starts on: the platform's own, when it is taught in the page's language. */
export function startOf(platform: PublicRoute[], lang: LocaleCode): LandingStart | null {
  const route = platform.find((each) => each.sourceLocale === lang);
  if (!route) {
    return null;
  }
  return {
    href: paths.route(lang, routeRef(route.spaceSlug, route.slug)),
    title: inLocale(route.title, lang, route.sourceLocale),
    sale: saleOf(route, lang),
  };
}
