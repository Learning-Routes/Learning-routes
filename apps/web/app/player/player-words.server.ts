import { PLAYER_TEXT } from "@learning-routes/core/copy/player";
import { TUTOR_PANEL_TEXT } from "@learning-routes/core/copy/tutor-panel";
import { UI_COPY } from "@learning-routes/core/copy/ui";
import type { LocaleCode } from "@learning-routes/core/locales";
import { lessonWords } from "../app-pages/lesson-words.server";

// The player's words in the learner's language only. The topic's loader sends them with the
// beats, so the browser never downloads the other four languages' tables.

export function playerWords(locale: LocaleCode) {
  return {
    player: PLAYER_TEXT[locale],
    tutor: TUTOR_PANEL_TEXT[locale],
    ui: UI_COPY[locale],
    // The lesson's and practice's words: the player draws some beats with the lesson's own
    // blocks, and names each kind of beat with the practice's.
    lesson: lessonWords(locale),
  };
}

export type PlayerWords = ReturnType<typeof playerWords>;
