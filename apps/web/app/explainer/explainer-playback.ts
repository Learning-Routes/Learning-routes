import type { ExplainerBeat, ExplainerChapter } from "@learning-routes/core/content/explainer";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { type ChapterPlan, type Clock, estimatedPlan } from "./explainer-clock";
import { type Frame, frameAt, sameFrame } from "./explainer-frame";
import { clockText } from "./explainer-text";
import { recordedPlans } from "./explainer-voice";

// The player's moving parts as hooks: the chapters' timings, the stage's frame, the tick that
// follows the clock, and where the learner left off.

const SAVE_EVERY = 5;

export interface Saved {
  chapter: number;
  at: number;
  /** The furthest chapter open: the ones before it were answered right. */
  reached?: number;
  /** How far into that chapter the learner has heard, the limit of skipping ahead. */
  furthest?: number;
}

export function loadPlace(key: string): Saved | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null") as Saved | null;
    return value && Number.isInteger(value.chapter) && Number.isFinite(value.at) ? value : null;
  } catch {
    return null;
  }
}

export function savePlace(key: string, value: Saved) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private windows refuse storage: the video still plays, it only starts from the top.
  }
}

/** Every chapter's timing: estimated at once, then from its recording when the bucket has one. */
export function usePlans(
  chapters: ExplainerChapter[],
  locale: string,
  source: string,
): ChapterPlan[] {
  const [plans, setPlans] = useState(() =>
    chapters.map((chapter) => estimatedPlan(chapter, locale, source)),
  );
  useEffect(() => {
    let live = true;
    const estimated = chapters.map((chapter) => estimatedPlan(chapter, locale, source));
    void recordedPlans(chapters, estimated, locale, source).then((found) => {
      if (live) {
        setPlans(found);
      }
    });
    return () => {
      live = false;
    };
  }, [chapters, locale, source]);
  return plans;
}

export interface Stage {
  frame: Frame;
  paint: (t: number) => void;
  range: RefObject<HTMLInputElement | null>;
  time: RefObject<HTMLSpanElement | null>;
}

/** The frame on screen, and the bar's position and time, which change without rendering. */
export function useStage(beats: readonly ExplainerBeat[], plan: ChapterPlan): Stage {
  const [frame, setFrame] = useState<Frame>(() => frameAt(beats, plan, 0));
  const range = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const paint = useCallback(
    (t: number) => {
      const next = frameAt(beats, plan, t);
      setFrame((before) => (sameFrame(before, next) ? before : next));
      if (range.current && document.activeElement !== range.current) {
        range.current.value = String(Math.round(t * 10));
      }
      if (time.current) {
        time.current.textContent = `${clockText(t)} / ${clockText(plan.times.duration)}`;
      }
    },
    [beats, plan],
  );
  return { frame, paint, range, time };
}

/** While playing, paint every animation frame, keep the place, and end the chapter on time. */
export function useTicker(options: {
  playing: boolean;
  clock: Clock;
  duration: number;
  paint: (t: number) => void;
  onEnd: () => void;
  onSave: (t: number) => void;
}) {
  const { playing, clock, duration, paint, onEnd, onSave } = options;
  const lastSaved = useRef(0);
  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    let raf = 0;
    const tick = () => {
      const t = clock.now();
      if (t >= duration) {
        onEnd();
        return;
      }
      paint(t);
      if (Math.abs(t - lastSaved.current) > SAVE_EVERY) {
        lastSaved.current = t;
        onSave(t);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, clock, duration, paint, onEnd, onSave]);
}

export type KeyAction = "toggle" | "back" | "forward" | "previous" | "next" | "captions" | null;

/** What a key does on the player, if anything; controls keep their own keys. */
export function keyAction(key: string, tag: string): KeyAction {
  const control = tag === "SELECT" || tag === "INPUT";
  const actions: Record<string, KeyAction> = {
    " ": tag === "BUTTON" || tag === "SELECT" ? null : "toggle",
    k: control ? null : "toggle",
    ArrowLeft: control ? null : "back",
    ArrowRight: control ? null : "forward",
    "[": "previous",
    "]": "next",
    c: control ? null : "captions",
  };
  return actions[key] ?? null;
}
