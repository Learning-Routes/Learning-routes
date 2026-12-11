import { APP_PAGES_TEXT } from "@learning-routes/core/copy/app-pages";
import { MY_ROUTES_TEXT } from "@learning-routes/core/copy/my-routes";
import { SHELL_TEXT } from "@learning-routes/core/copy/shell";
import { UI_COPY } from "@learning-routes/core/copy/ui";
import type { LocaleCode } from "@learning-routes/core/locales";

// The app frame's words (header, side panel, the pages' shared lines) in the reader's language
// only. The frame's loader (routes/app-shell) sends them once; pages read them with useFrameWords,
// so the browser never downloads the other languages' tables.

export function frameWords(locale: LocaleCode) {
  return {
    appPages: APP_PAGES_TEXT[locale],
    myRoutes: MY_ROUTES_TEXT[locale],
    shell: SHELL_TEXT[locale],
    ui: UI_COPY[locale],
  };
}

export type FrameWords = ReturnType<typeof frameWords>;
