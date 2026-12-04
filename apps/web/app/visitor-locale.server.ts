import { askedLocale, LOCALES, type LocaleCode } from "@learning-routes/core/locales";

// Which language a first-time visitor reads the site in. What their browser asks for comes first:
// it is their own choice, and it travels with them. Where it names none of our languages, the
// country their connection comes from decides. Only that country's two letters are read here,
// never an address, and nothing is kept.

/** Countries where one of our languages is the one most people read, by ISO 3166-1 code. */
const COUNTRIES: Record<Exclude<LocaleCode, "en">, string> = {
  es: "AR BO CL CO CR CU DO EC ES GQ GT HN MX NI PA PE PR PY SV UY VE",
  pt: "AO BR CV GW MZ PT ST TL",
  fr: "BF BJ CD CG CI CM FR GA GN HT MC MG ML NE SN TD TG",
  it: "IT SM VA",
};

/** The language most people read in a country, or English anywhere we have no better answer. */
export function localeOfCountry(country: string): LocaleCode {
  const code = country.toUpperCase();
  for (const [locale, countries] of Object.entries(COUNTRIES)) {
    if (countries.split(" ").includes(code)) {
      return locale as LocaleCode;
    }
  }
  return "en";
}

/**
 * The language for a visitor we know nothing else about: their browser's, else their country's,
 * else the site's own.
 */
export function visitorLocale(
  acceptLanguage: string | null | undefined,
  country: string | null | undefined,
): LocaleCode {
  const [source] = LOCALES;
  return askedLocale(acceptLanguage) ?? (country ? localeOfCountry(country) : source);
}
