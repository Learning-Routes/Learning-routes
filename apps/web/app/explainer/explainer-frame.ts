import type { ExplainerBeat } from "@learning-routes/core/content/explainer";
import { revealsOf, wordsShown } from "@learning-routes/core/content/explainer-pieces";
import {
  findSaid,
  markerCount,
  type WordTime,
} from "@learning-routes/core/content/explainer-timing";
import type { ChapterPlan } from "./explainer-clock";

// What the stage shows at one moment of a chapter. Pure: the player asks for a frame every
// animation frame and renders only when the answer changes, so the picture moves at the voice's
// pace while React works a few times a second.

export interface Frame {
  beat: number;
  /** How many of the piece's parts are on screen. */
  shown: number;
  /**
   * For each phrase the piece shows, how far the voice is through it: whole words said, plus a
   * half while the next one is being said. 2.5 is "two said, the third now".
   */
  lit: number[];
  /** The caption: the sentence being said, and which of its words is being said. */
  caption: { words: string[]; now: number };
}

const SENTENCE_END = /[.?!]$/;

function captionOf(words: WordTime[], t: number): Frame["caption"] {
  const next = words.findIndex((word) => t < word.end);
  // Between two words the caption stays on what was just said; it never shows words ahead of the voice.
  const between = next > 0 && t < (words[next]?.start ?? 0);
  const at = next === -1 ? words.length - 1 : between ? next - 1 : next;
  let from = at;
  while (from > 0 && !SENTENCE_END.test(words[from - 1]?.text ?? "") && at - from < 14) {
    from -= 1;
  }
  let to = at;
  while (to < words.length - 1 && !SENTENCE_END.test(words[to]?.text ?? "") && to - from < 16) {
    to += 1;
  }
  const line = words.slice(from, to + 1);
  return {
    words: line.map((word) => word.text),
    now: (words[at]?.start ?? 0) <= t ? at - from : -1,
  };
}

export function frameAt(beats: readonly ExplainerBeat[], plan: ChapterPlan, t: number): Frame {
  const times = plan.times.beats;
  let beat = times.findIndex((time) => t < time.end);
  if (beat === -1) {
    beat = times.length - 1;
  }
  const time = times[beat];
  const piece = beats[beat]?.piece;
  if (!time || !piece) {
    return { beat: 0, shown: 0, lit: [], caption: { words: [], now: -1 } };
  }
  // Parts the narration never marks are there from the start; the marked ones come in on their word.
  const unmarked = Math.max(0, revealsOf(piece) - markerCount(plan.says[beat] ?? ""));
  const shown = unmarked + time.reveals.filter((reveal) => reveal <= t).length;
  const lit = wordsShown(piece).map((phrase) => {
    const words = findSaid(time.words, phrase);
    if (!words) {
      return 0;
    }
    const said = words.filter((word) => word.end <= t).length;
    return words[said] && (words[said]?.start ?? Number.POSITIVE_INFINITY) <= t ? said + 0.5 : said;
  });
  return { beat, shown, lit, caption: captionOf(time.words, t) };
}

export const sameFrame = (a: Frame, b: Frame) =>
  a.beat === b.beat &&
  a.shown === b.shown &&
  a.caption.now === b.caption.now &&
  a.caption.words.length === b.caption.words.length &&
  a.caption.words[0] === b.caption.words[0] &&
  a.lit.join() === b.lit.join();
