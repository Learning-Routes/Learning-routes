import { SIGN_IN_TEXT } from "@learning-routes/core/copy/sign-in";
import { UI_COPY } from "@learning-routes/core/copy/ui";
import type { LocaleCode } from "@learning-routes/core/locales";

// Signing in's words in the reader's language only: the loaders of sign-in, its confirmation
// and Empezar send them, so the browser never downloads the other languages' tables.

export function signInWords(locale: LocaleCode) {
  return { signIn: SIGN_IN_TEXT[locale], ui: UI_COPY[locale] };
}

export type SignInWords = ReturnType<typeof signInWords>;
