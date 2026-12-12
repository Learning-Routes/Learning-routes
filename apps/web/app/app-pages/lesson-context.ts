import type { LessonBlock } from "@learning-routes/core/content/lesson-view";
import type { MdNode } from "@learning-routes/core/content/markdown";
import type { ExplainerText } from "@learning-routes/core/copy/explainer";
import type { LessonText } from "@learning-routes/core/copy/lesson";
import type { PracticeText } from "@learning-routes/core/copy/practice";
import type { LocaleCode } from "@learning-routes/core/locales";
import { createContext, type ReactNode, useContext } from "react";

/** What every block's view is given. */
export interface ViewContext {
  block: LessonBlock;
  locale: LocaleCode;
  source: string;
  words: LessonText;
  practice: PracticeText;
  /** Whose space the lesson is in, in the reader's language. */
  creator: string;
  text: (value: unknown) => string;
  /** A Markdown field, in the reader's language. */
  md: (field: keyof LessonBlock["md"]) => MdNode[] | undefined;
  /** The check block, which holds its own state in lesson-parts. */
  question: (block: LessonBlock) => ReactNode;
}

/** A lesson's words in the reader's language, sent by the page's loader (lesson-words.server). */
export interface LessonWords {
  lesson: LessonText;
  practice: PracticeText;
  explainer: ExplainerText;
}

export const LessonWordsContext = createContext<LessonWords | null>(null);

export function useLessonWords(): LessonWords {
  const words = useContext(LessonWordsContext);
  if (!words) {
    throw new Error("lesson words outside a page that sends them");
  }
  return words;
}
