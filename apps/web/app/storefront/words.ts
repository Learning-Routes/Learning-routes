import type { LocaleCode } from "@learning-routes/core/locales";
import type { LocalizedText } from "@learning-routes/core/localized-text";

// What every page does with its words: fill a template, pick a text's language, and change one
// language of a text.
// No copy is imported here, so these cost a page nothing.

const PLACEHOLDER = /\{(\w+)\}/g;

/** The template with each {name} replaced. */
export function filled(template: string, values: Record<string, string | number>): string {
  return template.replace(PLACEHOLDER, (whole, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : whole,
  );
}

/** A text in this locale, or else in its source locale, or else in whichever it has. */
export function inLocale(
  text: LocalizedText | null | undefined,
  locale: LocaleCode,
  source?: string,
): string {
  if (!text) {
    return "";
  }
  const byLocale = text as Record<string, string | undefined>;
  return (
    byLocale[locale] ?? (source ? byLocale[source] : undefined) ?? Object.values(text)[0] ?? ""
  );
}

/** The text with one language set, or taken out when empty; null when no language is left. */
export function withLocale(
  text: LocalizedText | null | undefined,
  locale: LocaleCode,
  said: string,
): LocalizedText | null {
  const { [locale]: _replaced, ...others } = text ?? {};
  const next = said ? { ...others, [locale]: said } : others;
  return Object.keys(next).length > 0 ? next : null;
}
