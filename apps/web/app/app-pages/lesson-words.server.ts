import { EXPLAINER_TEXT } from "@learning-routes/core/copy/explainer";
import { LESSON_TEXT } from "@learning-routes/core/copy/lesson";
import { PRACTICE_TEXT } from "@learning-routes/core/copy/practice";
import type { LocaleCode } from "@learning-routes/core/locales";
import type { LessonWords } from "./lesson-context";

// A lesson's words in the reader's language only: the loaders of the lesson, the creator's preview
// and the player send them, so the browser never downloads the other languages' tables.

export function lessonWords(locale: LocaleCode): LessonWords {
  return {
    lesson: LESSON_TEXT[locale],
    practice: PRACTICE_TEXT[locale],
    explainer: EXPLAINER_TEXT[locale],
  };
}
