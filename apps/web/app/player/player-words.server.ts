import { PLAYER_TEXT } from "@learning-routes/core/copy/player";
import { PRACTICE_TEXT } from "@learning-routes/core/copy/practice";
import { TUTOR_PANEL_TEXT } from "@learning-routes/core/copy/tutor-panel";
import { UI_COPY } from "@learning-routes/core/copy/ui";
import type { LocaleCode } from "@learning-routes/core/locales";

// The player's words in the learner's language only. The topic's loader sends them with the
// beats, so the browser never downloads the other four languages' tables.

export function playerWords(locale: LocaleCode) {
  return {
    player: PLAYER_TEXT[locale],
    kinds: PRACTICE_TEXT[locale].kinds,
    opening: PRACTICE_TEXT[locale].opening,
    tutor: TUTOR_PANEL_TEXT[locale],
    ui: UI_COPY[locale],
  };
}

export type PlayerWords = ReturnType<typeof playerWords>;
