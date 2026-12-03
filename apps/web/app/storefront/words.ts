import type { LocaleCode } from "@learning-routes/core/locales";
import type { LocalizedText } from "@learning-routes/core/localized-text";

// The two things every page does with its words: fill a template, and pick a text's language.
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
