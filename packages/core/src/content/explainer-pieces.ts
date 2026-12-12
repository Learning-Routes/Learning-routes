// What each explainer piece shows (Platform STEP 24 §2), shared by core's rules and the browser
// player, so the parts a marker may reveal and the words the voice must say are counted once. The
// shape is written out rather than taken from explainer.ts, so the browser never reaches zod.

interface Said {
  words: string;
}

/** What these rules read of a piece: core's Piece (explainer.ts) fits it. */
export type PieceShape =
  | { kind: "title"; line?: unknown }
  | { kind: "phrase"; words: string; sound?: string | undefined }
  | { kind: "timeline" | "list"; items: Said[] }
  | { kind: "compare"; a: Said; b: Said }
  | { kind: "dialogue"; lines: Said[] }
  | { kind: "mistake"; wrong: string; right: string }
  | { kind: "pattern"; rows: unknown[]; short?: string | undefined };

/** How many parts a piece can show one after another: the most markers its narration may carry. */
export function revealsOf(piece: PieceShape): number {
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
export function wordsShown(piece: PieceShape): string[] {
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
