import type { LocaleCode } from "@learning-routes/core/locales";
import type { PublicRoute, PublicSpace } from "@learning-routes/public-read/reads";
import { inLocale } from "./words";

/**
 * schema.org/Course for a route's page (Platform STEP 4 §5.4). Nothing is sold for good: a free
 * route is free, and a paid one opens its first modules for nothing and the rest with Plus
 * (Platform STEP 26), so it is partly free and names no price of its own.
 */
export function courseData({
  route,
  space,
  locale,
  canonical,
}: {
  route: PublicRoute;
  space: PublicSpace;
  locale: LocaleCode;
  canonical: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: inLocale(route.title, locale, route.sourceLocale),
    description: inLocale(route.description, locale, route.sourceLocale),
    url: canonical,
    inLanguage: route.sourceLocale,
    provider: { "@type": "Organization", name: inLocale(space.name, locale) },
    offers: {
      "@type": "Offer",
      category: route.pricing === "paid" ? "Partially Free" : "Free",
    },
  };
}
