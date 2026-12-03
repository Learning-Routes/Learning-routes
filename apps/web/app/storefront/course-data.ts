import type { LocaleCode } from "@learning-routes/core/locales";
import type { PublicRoute, PublicSpace } from "@learning-routes/public-read/reads";
import { priceAsNumber } from "./price";
import { inLocale } from "./words";

/** schema.org/Course for a route's page (Platform STEP 4 §5.4). */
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
    ...(route.pricing === "paid" && route.priceMinor !== null && route.currency !== null
      ? {
          offers: {
            "@type": "Offer",
            price: priceAsNumber(route.priceMinor, route.currency),
            priceCurrency: route.currency,
            category: "Paid",
          },
        }
      : {}),
  };
}
