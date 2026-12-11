import { useRouteLoaderData } from "react-router";
import type { FrameWords } from "./frame-words.server";

// What a page inside the app frame reads its shared words from (frame-words.server).

export type { FrameWords };

const FRAME = "routes/app-shell";

export function useFrameWords(): FrameWords {
  const frame = useRouteLoaderData(FRAME) as { words?: FrameWords } | undefined;
  if (!frame?.words) {
    throw new Error("frame words outside the app frame");
  }
  return frame.words;
}

/** The same words for a page's meta, which gets the matches rather than hooks. */
export function frameWordsOf(
  matches: ReadonlyArray<{ id: string; data?: unknown } | undefined>,
): FrameWords | undefined {
  const frame = matches.find((match) => match?.id === FRAME)?.data as
    | { words?: FrameWords }
    | undefined;
  return frame?.words;
}
