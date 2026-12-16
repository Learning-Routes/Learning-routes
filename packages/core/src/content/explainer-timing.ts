// When each part of an explainer happens (Platform STEP 24 §3). Pure and import-free, so the
// browser player loads it: the same rules time a chapter from a recording's alignment, or from an
// estimate when there is no recording yet.
//
// A beat's narration carries markers, "[1]", "[2]", at the word where its piece shows its next
// part. The markers are never spoken or shown: they become moments in time.

const MARK = /\[(\d{1,2})\]/g;
/** Characters a second when there is no recording to time from: a calm teaching pace. */
export const ESTIMATED_PACE = 14;
const PAUSE_AFTER_SENTENCE = 0.35;
const PAUSE_AFTER_COMMA = 0.15;
const SENTENCE_END = /[.?!:]/;
const CLAUSE_END = /[,;]/;

/** The words a recording says for a beat: its narration without markers, spaces made single. */
export function spokenText(say: string): string {
  return say.replace(MARK, "").replace(/\s+/g, " ").trim();
}

/** How many markers a beat's narration carries. */
export function markerCount(say: string): number {
  return [...say.matchAll(MARK)].length;
}

/** A beat's spoken text and, for each marker in order, the character it falls on. */
function withMarks(say: string): { text: string; marks: number[] } {
  let text = "";
  const marks: number[] = [];
  let rest = 0;
  for (const match of say.matchAll(MARK)) {
    text += say.slice(rest, match.index);
    marks.push(text.length);
    rest = match.index + match[0].length;
  }
  text += say.slice(rest);
  // Make spaces single without moving the marks: count what is removed before each one.
  const single = text.replace(/\s+/g, " ");
  const lead = single.length - single.trimStart().length;
  const shift = (at: number) => text.slice(0, at).replace(/\s+/g, " ").length - Math.min(lead, at);
  return { text: single.trim(), marks: marks.map(shift) };
}

export interface ChapterScript {
  /** What the recording says: every beat's spoken text, joined by a space. */
  text: string;
  /** For each beat, the character its text starts at and the characters of its markers. */
  beats: { start: number; end: number; marks: number[] }[];
}

/** One chapter's narration as one text, with where each beat and marker falls in it. */
export function chapterScript(says: readonly string[]): ChapterScript {
  let text = "";
  const beats: ChapterScript["beats"] = [];
  for (const say of says) {
    const part = withMarks(say);
    const start = text.length === 0 ? 0 : text.length + 1;
    text = text.length === 0 ? part.text : `${text} ${part.text}`;
    beats.push({
      start,
      end: start + part.text.length,
      marks: part.marks.map((mark) => start + mark),
    });
  }
  return { text, beats };
}

/** Per character, when it starts and ends in seconds: what ElevenLabs' with-timestamps returns. */
export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/** A stand-in for a recording: a calm pace, with a breath after commas and sentences. */
export function estimatedAlignment(text: string, pace = ESTIMATED_PACE): Alignment {
  const characters = [...text];
  const starts: number[] = [];
  const ends: number[] = [];
  let now = 0;
  for (const character of characters) {
    starts.push(now);
    now += 1 / pace;
    ends.push(now);
    if (SENTENCE_END.test(character)) {
      now += PAUSE_AFTER_SENTENCE;
    } else if (CLAUSE_END.test(character)) {
      now += PAUSE_AFTER_COMMA;
    }
  }
  return {
    characters,
    character_start_times_seconds: starts,
    character_end_times_seconds: ends,
  };
}

/** Whether an alignment belongs to this text: one entry per character, times never going back. */
export function fits(alignment: Alignment, text: string): boolean {
  const { characters, character_start_times_seconds: starts } = alignment;
  const ends = alignment.character_end_times_seconds;
  return (
    characters.join("") === text &&
    starts.length === characters.length &&
    ends.length === characters.length &&
    starts.every((start, i) => Number.isFinite(start) && start >= (starts[i - 1] ?? 0))
  );
}

export interface WordTime {
  /** The word as written, punctuation included. */
  text: string;
  /** Character offsets in the chapter text. */
  from: number;
  to: number;
  start: number;
  end: number;
}

export interface BeatTime {
  start: number;
  end: number;
  /** When each marker's part appears, in order. */
  reveals: number[];
  /** The beat's words with their times: captions and the words a phrase lights up. */
  words: WordTime[];
}

export interface ChapterTimes {
  duration: number;
  beats: BeatTime[];
}

/**
 * Every beat's start and end, its reveals and its words, in seconds. An alignment that does not
 * belong to the text is set aside for the estimate, so a wrong file shows late, never wrong.
 */
export function chapterTimes(script: ChapterScript, given?: Alignment | null): ChapterTimes {
  const alignment = given && fits(given, script.text) ? given : estimatedAlignment(script.text);
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;
  const last = Math.max(0, starts.length - 1);
  const at = (index: number) => starts[Math.min(Math.max(index, 0), last)] ?? 0;
  const duration = ends.at(-1) ?? 0;
  const words = wordsOf(script.text, starts, ends);
  const beats = script.beats.map((beat, index) => {
    const next = script.beats[index + 1];
    return {
      start: index === 0 ? 0 : at(beat.start),
      end: next ? at(next.start) : duration,
      reveals: beat.marks.map((mark) => at(mark)),
      words: words.filter((word) => word.from >= beat.start && word.to <= beat.end),
    };
  });
  return { duration, beats };
}

function wordsOf(text: string, starts: number[], ends: number[]): WordTime[] {
  const found: WordTime[] = [];
  for (const match of text.matchAll(/\S+/g)) {
    const from = match.index;
    const to = from + match[0].length;
    found.push({ text: match[0], from, to, start: starts[from] ?? 0, end: ends[to - 1] ?? 0 });
  }
  return found;
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .trim();

/**
 * Where a phrase is said inside a beat: the run of the beat's words that spells it, ignoring case,
 * accents and punctuation. Null when the beat never says it.
 */
export function findSaid(words: readonly WordTime[], phrase: string): WordTime[] | null {
  const wanted = fold(phrase).split(" ").filter(Boolean);
  if (wanted.length === 0) {
    return null;
  }
  // A hyphenated word ("twenty-one") folds into several parts; each part remembers its word.
  const parts = words.flatMap((word, at) =>
    fold(word.text)
      .split(" ")
      .filter(Boolean)
      .map((text) => ({ text, at })),
  );
  for (let i = 0; i + wanted.length <= parts.length; i += 1) {
    if (wanted.every((part, j) => parts[i + j]?.text === part)) {
      const first = parts[i]?.at ?? 0;
      const last = parts[i + wanted.length - 1]?.at ?? first;
      return words.slice(first, last + 1);
    }
  }
  return null;
}

/** Whether a narration says a phrase, by the same rule the player lights it with. */
export function says(say: string, phrase: string): boolean {
  const text = spokenText(say);
  return findSaid(wordsOf(text, [], []), phrase) !== null;
}
