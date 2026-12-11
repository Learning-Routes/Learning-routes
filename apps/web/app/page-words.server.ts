import { ADMIN_TEXT } from "@learning-routes/core/copy/admin";
import { ASSISTANT_TEXT } from "@learning-routes/core/copy/assistant";
import { CONNECT_TEXT } from "@learning-routes/core/copy/connect";
import { CREATOR_CREATIONS_TEXT } from "@learning-routes/core/copy/creator-creations";
import { CREATOR_HUB_TEXT } from "@learning-routes/core/copy/creator-hub";
import { CREATOR_PAGE_TEXT } from "@learning-routes/core/copy/creator-page";
import { TEACH_COST_TEXT } from "@learning-routes/core/copy/teach-cost";
import { type LocaleCode, negotiateLocale } from "@learning-routes/core/locales";

// A page's own words, in the reader's language only. Its loader returns
// `pageWords: pageWords(locale, "creatorHub", …)` with the tables the page draws, and the page
// reads them with usePageWords (page-words.ts), so the browser never downloads the other
// languages' tables.

const TABLES = {
  admin: ADMIN_TEXT,
  assistant: ASSISTANT_TEXT,
  connect: CONNECT_TEXT,
  creations: CREATOR_CREATIONS_TEXT,
  creatorHub: CREATOR_HUB_TEXT,
  creatorPage: CREATOR_PAGE_TEXT,
  teachCost: TEACH_COST_TEXT,
};

type Tables = typeof TABLES;
export type WordsKey = keyof Tables;
/** Every table a page can ask for, in one language. */
export type AllPageWords = { [K in WordsKey]: Tables[K][LocaleCode] };

export function pageWords<K extends WordsKey>(
  locale: LocaleCode,
  ...keys: K[]
): Pick<AllPageWords, K> {
  return Object.fromEntries(keys.map((key) => [key, TABLES[key][locale]])) as Pick<AllPageWords, K>;
}

/** The page's language, as every app page negotiates it, and its words in that language. */
export function localeAndWords<K extends WordsKey>(request: Request, ...keys: K[]) {
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  return { locale, pageWords: pageWords(locale, ...keys) };
}
