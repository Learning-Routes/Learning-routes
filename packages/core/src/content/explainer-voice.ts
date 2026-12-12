import { chapterScript } from "./explainer-timing";

// What an explainer chapter's recording says (Platform STEP 24 §3), shared by the script that
// records it and the player that finds it: the same language, the same words, so the same hash.
// The shape is written out rather than taken from explainer.ts, so the browser never reaches zod.

type Texts = Partial<Record<string, string>>;

interface ChapterShape {
  title: Texts;
  beats: { say: Texts }[];
}

export interface Narration {
  /** The language the chapter is told in: the reader's when every beat has it, else the route's. */
  lang: string;
  says: string[];
  /** The words of the recording, every beat's narration without markers, joined. */
  text: string;
}

const hasAll = (chapter: ChapterShape, lang: string) =>
  chapter.beats.every((beat) => typeof beat.say[lang] === "string" && beat.say[lang] !== "");

export function narrationOf(chapter: ChapterShape, locale: string, source: string): Narration {
  const first = Object.keys(chapter.beats[0]?.say ?? {})[0] ?? source;
  const lang = hasAll(chapter, locale) ? locale : hasAll(chapter, source) ? source : first;
  const says = chapter.beats.map((beat) => beat.say[lang] ?? "");
  return { lang, says, text: chapterScript(says).text };
}

/** Every chapter recording a route's explainers need, in each language they are told in, once. */
export function explainerNarrations(
  blocks: { kind: string; data: Record<string, unknown> }[],
): Narration[] {
  const found = new Map<string, Narration>();
  for (const block of blocks) {
    const chapters = (block.data.data as { chapters?: ChapterShape[] } | undefined)?.chapters;
    if (block.kind !== "motion" || block.data.scene !== "explainer" || !Array.isArray(chapters)) {
      continue;
    }
    for (const chapter of chapters) {
      for (const lang of Object.keys(chapter.title ?? {})) {
        const narration = narrationOf(chapter, lang, lang);
        found.set(`${narration.lang}\n${narration.text}`, narration);
      }
    }
  }
  return [...found.values()];
}
