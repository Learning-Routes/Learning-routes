import type { Explainer } from "@learning-routes/core/content/explainer";
import type { ExplainerText } from "@learning-routes/core/copy/explainer";

// What the shell and the player both need: their props, and a few rules about an explainer's words.

/** Sent up from the player once every chapter was passed, so a lesson player can let the learner on. */
export const HEARD = "lr:explainer-heard";

export interface ExplainerProps {
  explainer: Explainer;
  id: string;
  /** The reader's language, and the route's own when a text has no version in it. */
  locale: string;
  source: string;
  words: ExplainerText;
  text: (value: unknown) => string;
}

const MARK = /\[\d{1,2}\]/g;
const SPACES = /\s+/g;
/** A beat's words as they are said: its narration without markers. */
export const spoken = (say: string) => say.replace(MARK, "").replace(SPACES, " ").trim();

/** An option is the taught words as they are, or a text in the reader's language. */
export const optionText = (option: unknown, text: (value: unknown) => string) =>
  typeof option === "string" ? option : text(option);

export const clockText = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
