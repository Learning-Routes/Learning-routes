import { CATALOG_TEXT, LANGUAGE_NAMES } from "@learning-routes/core/copy/catalog";
import type { LocaleCode } from "@learning-routes/core/locales";
import { filled } from "./words";

// How a storefront page says a route's facts, in words (Platform STEP 4 §3.2). Apart from
// words.ts, so the pages that only fill a template do not load the catalog's copy.

const AND: Record<LocaleCode, string> = { es: "y", en: "and", pt: "e", fr: "et", it: "e" };

function moduleWords(locale: LocaleCode, count: number): string {
  const words = CATALOG_TEXT[locale];
  return filled(count === 1 ? words.moduleOne : words.moduleMany, { n: count });
}

function topicWords(locale: LocaleCode, count: number): string {
  const words = CATALOG_TEXT[locale];
  return filled(count === 1 ? words.topicOne : words.topicMany, { n: count });
}

/** "3 módulos y 14 temas". */
export function moduleAndTopicWords(
  locale: LocaleCode,
  route: { moduleCount: number; lessonCount: number },
): string {
  const [modules, topics] = [
    moduleWords(locale, route.moduleCount),
    topicWords(locale, route.lessonCount),
  ];
  return `${modules} ${AND[locale]} ${topics}`;
}

/** "3 módulos y 14 temas, en español". */
export function routeFacts(
  locale: LocaleCode,
  route: { moduleCount: number; lessonCount: number; sourceLocale: string },
): string {
  return filled(CATALOG_TEXT[locale].facts, {
    modules: moduleWords(locale, route.moduleCount),
    topics: topicWords(locale, route.lessonCount),
    language: LANGUAGE_NAMES[locale][route.sourceLocale as LocaleCode] ?? route.sourceLocale,
  });
}
