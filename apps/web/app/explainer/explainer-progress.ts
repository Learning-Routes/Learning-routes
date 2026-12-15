import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadPlace, savePlace } from "./explainer-playback";
import { HEARD } from "./explainer-text";

// The video goes in order: a chapter opens once the one before it was answered right, and inside
// the chapter not yet passed the learner can go back but not skip ahead of what they have heard.
// What was passed stays open to watch again, in any order. Kept beside the place in the browser.

export interface Progress {
  /** The furthest chapter open; past the last one once the whole video is passed. */
  reached: number;
  isOpen: (chapter: number) => boolean;
  isPassed: (chapter: number) => boolean;
  /** The latest second the learner may move to in a chapter. */
  limit: (chapter: number, now: number) => number;
  heard: (chapter: number, at: number) => void;
  pass: (chapter: number) => void;
  write: (chapter: number, at: number) => void;
  /** What was heard, then the place: the player calls it every few seconds and on pause. */
  keep: (chapter: number, at: number) => void;
}

export function useProgress(key: string, count: number): Progress {
  const [reached, setReached] = useState(() => {
    const saved = loadPlace(key)?.reached ?? 0;
    return Number.isInteger(saved) ? Math.min(Math.max(saved, 0), count) : 0;
  });
  const reachedNow = useRef(reached);
  const furthest = useRef(loadPlace(key)?.furthest ?? 0);
  const write = useCallback(
    (chapter: number, at: number) =>
      savePlace(key, { chapter, at, reached: reachedNow.current, furthest: furthest.current }),
    [key],
  );
  const heard = useCallback((chapter: number, at: number) => {
    if (chapter === reachedNow.current) {
      furthest.current = Math.max(furthest.current, at);
    }
  }, []);
  const pass = useCallback(
    (chapter: number) => {
      if (chapter === reachedNow.current) {
        reachedNow.current = chapter + 1;
        furthest.current = 0;
        setReached(chapter + 1);
        write(Math.min(chapter + 1, count - 1), 0);
      }
    },
    [count, write],
  );
  return useMemo(
    () => ({
      reached,
      isOpen: (chapter: number) => chapter <= reached,
      isPassed: (chapter: number) => chapter < reached,
      limit: (chapter: number, now: number) =>
        chapter < reachedNow.current ? Number.POSITIVE_INFINITY : Math.max(furthest.current, now),
      heard,
      pass,
      write,
      keep: (chapter: number, at: number) => {
        heard(chapter, at);
        write(chapter, at);
      },
    }),
    [reached, heard, pass, write],
  );
}

/** Tells the page around the player, once, that every chapter was passed (see HEARD). */
export function useHeardSignal(heard: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (heard) {
      root.current?.dispatchEvent(new CustomEvent(HEARD, { bubbles: true }));
    }
  }, [heard]);
  return root;
}
