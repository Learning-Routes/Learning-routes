import * as z from "zod";
import { type Locale, LocalizedText } from "../localized-text";
import { chapterScript, chapterTimes, markerCount, says, spokenText } from "./explainer-timing";

// A long explanatory video the page draws (Platform STEP 24): chapters of beats, each beat one
// piece on screen and what the voice says over it, each chapter ending in a question. It is the
// `data` of a motion block whose scene is "explainer". It comes from a stranger's model like any
// block, so every string is bounded and the rules below say what makes it teach and not just play.

export const EXPLAINER_SCENE = "explainer";

export const EXPLAINER_LIMITS = {
  chapters: 8,
  beatsPerChapter: 14,
  wordsPerBeat: 45,
  shortestChapterSeconds: 30,
  longestChapterSeconds: 180,
} as const;

/** What the lesson teaches, written as it is said: not translated, so one string. */
const Words = z.string().trim().min(1).max(120);
const Short = LocalizedText;

const Item = z.strictObject({ words: Words, note: Short });
const Side = z.strictObject({ tag: Short, words: Words, note: Short });

export const PIECES = {
  title: z.strictObject({ kind: z.literal("title"), heading: Short, line: Short.optional() }),
  phrase: z.strictObject({
    kind: z.literal("phrase"),
    words: Words,
    /** How it sounds, the stressed part between asterisks: "gud *MOR*-ning". */
    sound: z.string().trim().min(1).max(80).optional(),
    meaning: Short,
  }),
  timeline: z.strictObject({ kind: z.literal("timeline"), items: z.array(Item).min(2).max(5) }),
  compare: z.strictObject({ kind: z.literal("compare"), a: Side, b: Side }),
  dialogue: z.strictObject({
    kind: z.literal("dialogue"),
    people: z.tuple([z.string().trim().min(1).max(30), z.string().trim().min(1).max(30)]),
    lines: z
      .array(z.strictObject({ by: z.string().trim().min(1).max(30), words: Words, meaning: Short }))
      .min(2)
      .max(6),
  }),
  mistake: z.strictObject({
    kind: z.literal("mistake"),
    wrong: Words,
    context: Short,
    right: Words,
    why: Short,
  }),
  pattern: z.strictObject({
    kind: z.literal("pattern"),
    rows: z
      .array(
        z.strictObject({
          cells: z.array(z.string().trim().min(1).max(40)).min(1).max(3),
          note: Short.optional(),
        }),
      )
      .min(2)
      .max(6),
    short: z.string().trim().min(1).max(120).optional(),
  }),
  list: z.strictObject({ kind: z.literal("list"), items: z.array(Item).min(2).max(6) }),
} as const;

export const Piece = z.discriminatedUnion("kind", [
  PIECES.title,
  PIECES.phrase,
  PIECES.timeline,
  PIECES.compare,
  PIECES.dialogue,
  PIECES.mistake,
  PIECES.pattern,
  PIECES.list,
]);
export type Piece = z.infer<typeof Piece>;
export type PieceKind = Piece["kind"];

const Beat = z.strictObject({ piece: Piece, say: LocalizedText });

const Option = z.union([z.string().trim().min(1).max(120), LocalizedText]);
const Check = z.strictObject({
  prompt: LocalizedText,
  options: z.array(Option).min(2).max(4),
  answer: z.int().nonnegative(),
  why: LocalizedText,
});

const Chapter = z.strictObject({
  title: LocalizedText,
  goal: LocalizedText,
  beats: z.array(Beat).min(2).max(EXPLAINER_LIMITS.beatsPerChapter),
  check: Check,
});

export const Explainer = z.strictObject({
  chapters: z.array(Chapter).min(1).max(EXPLAINER_LIMITS.chapters),
});
export type Explainer = z.infer<typeof Explainer>;
export type ExplainerChapter = z.infer<typeof Chapter>;
export type ExplainerBeat = z.infer<typeof Beat>;

/** How many parts a piece can show one after another: the most markers its narration may carry. */
export function revealsOf(piece: Piece): number {
  switch (piece.kind) {
    case "title":
      return piece.line ? 1 : 0;
    case "phrase":
      return (piece.sound ? 1 : 0) + 1;
    case "timeline":
    case "list":
      return piece.items.length;
    case "compare":
      return 2;
    case "dialogue":
      return piece.lines.length;
    case "mistake":
      return 3;
    case "pattern":
      return piece.rows.length + (piece.short ? 1 : 0);
  }
}

/** The words a piece shows in the language being taught: the voice has to say each of them. */
export function wordsShown(piece: Piece): string[] {
  switch (piece.kind) {
    case "phrase":
      return [piece.words];
    case "timeline":
    case "list":
      return piece.items.map((item) => item.words);
    case "compare":
      return [piece.a.words, piece.b.words];
    case "dialogue":
      return piece.lines.map((line) => line.words);
    case "mistake":
      return [piece.wrong, piece.right];
    default:
      return [];
  }
}

const SPACES = /\s+/;
const wordCount = (text: string) => text.split(SPACES).filter(Boolean).length;
const localesOf = (text: LocalizedText) => Object.keys(text) as Locale[];

function beatProblems(beat: ExplainerBeat, locales: Locale[], at: string): string[] {
  const found: string[] = [];
  for (const locale of locales) {
    const say = beat.say[locale];
    if (say === undefined || spokenText(say) === "") {
      found.push(`${at}.say: needs the narration in ${locale}, like the chapter's title`);
      continue;
    }
    if (wordCount(spokenText(say)) > EXPLAINER_LIMITS.wordsPerBeat) {
      found.push(`${at}.say.${locale}: at most ${EXPLAINER_LIMITS.wordsPerBeat} words a beat`);
    }
    const most = revealsOf(beat.piece);
    if (markerCount(say) > most) {
      found.push(
        `${at}.say.${locale}: a ${beat.piece.kind} shows ${most} parts, so at most ${most} markers`,
      );
    }
    for (const words of wordsShown(beat.piece)) {
      if (!says(say, words)) {
        found.push(`${at}.say.${locale}: the screen shows "${words}", so the voice says it`);
      }
    }
  }
  if (beat.piece.kind === "dialogue") {
    const [left, right] = beat.piece.people;
    beat.piece.lines.forEach((line, index) => {
      if (line.by !== left && line.by !== right) {
        found.push(`${at}.piece.lines[${index}].by: one of ${left} and ${right}`);
      }
    });
  }
  return found;
}

function chapterProblems(chapter: ExplainerChapter, at: string): string[] {
  const locales = localesOf(chapter.title);
  const found = chapter.beats.flatMap((beat, index) =>
    beatProblems(beat, locales, `${at}.beats[${index}]`),
  );
  if (chapter.check.answer >= chapter.check.options.length) {
    found.push(`${at}.check.answer: the number of one of its options, counting from 0`);
  }
  for (const locale of locales) {
    const narration = chapter.beats.map((beat) => beat.say[locale] ?? "");
    const { duration } = chapterTimes(chapterScript(narration));
    if (duration > EXPLAINER_LIMITS.longestChapterSeconds) {
      found.push(
        `${at}: about ${Math.round(duration)} s in ${locale}; a chapter lasts at most 3 minutes, so split it`,
      );
    } else if (duration < EXPLAINER_LIMITS.shortestChapterSeconds) {
      found.push(
        `${at}: about ${Math.round(duration)} s in ${locale}; a chapter needs at least 30 seconds to teach`,
      );
    }
  }
  return found;
}

/** Every problem with an explainer's data, with its path; [] when it is ready to play. */
export function explainerProblems(data: unknown): string[] {
  const parsed = Explainer.safeParse(data);
  if (!parsed.success) {
    return parsed.error.issues.slice(0, 20).map((issue) => {
      const path = issue.path.map((part) =>
        typeof part === "number" ? `[${part}]` : `.${String(part)}`,
      );
      return `data${path.join("")}: ${issue.message}`;
    });
  }
  return parsed.data.chapters
    .flatMap((chapter, index) => chapterProblems(chapter, `data.chapters[${index}]`))
    .slice(0, 20);
}

/** Problems with a motion block's scene data: an explainer's, or none for the scenes v1 checks. */
export function motionProblems(block: { type: string; scene?: unknown; data?: unknown }): string[] {
  return block.type === "motion" && block.scene === EXPLAINER_SCENE
    ? explainerProblems(block.data)
    : [];
}
