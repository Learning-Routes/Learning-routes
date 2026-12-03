import type { LocaleCode } from "@learning-routes/core/locales";

// A route's price, kept away from the storefront's frame so a page that only says a price loads
// nothing else.

const MINOR_BASE = 10;

const format = (currency: string, locale: string) =>
  new Intl.NumberFormat(locale, { style: "currency", currency });

/** A price in words, in the page's language: 29,00 €. */
export function priceInWords(minor: number, currency: string, locale: LocaleCode): string {
  const words = format(currency, locale);
  const digits = words.resolvedOptions().maximumFractionDigits ?? 2;
  return words.format(minor / MINOR_BASE ** digits);
}

/** The price as a plain decimal in the currency's own units, for data: "29.00", or "2900" in yen. */
export function priceAsNumber(minor: number, currency: string): string {
  const digits = format(currency, "en").resolvedOptions().maximumFractionDigits ?? 2;
  return (minor / MINOR_BASE ** digits).toFixed(digits);
}
