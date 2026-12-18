import type { AnswerResult, PlayView } from "@learning-routes/core/actions/player";
import { useCallback, useEffect, useRef, useState } from "react";
import { callAction } from "../api";
import { firstOpen } from "./first-open";
import type { Submission } from "./shared";

// How the player moves through a topic: one beat at a time, graded on the server, then the end.
// A student's answers are kept on their enrollment; on a draft's practice the same grading runs
// and nothing is kept, so the one who makes the route tries it exactly as a student would.

export type PlaySource =
  | { kind: "enrollment"; enrollmentId: string; base: string }
  | { kind: "draft"; routeId: string }
  // The day's review: questions from across a route, rescheduled and kept off its progress.
  | { kind: "review"; enrollmentId: string };

/** Where the player leaves to, and where another topic of the same route is played. */
export function placesOf(source: PlaySource, topic: number) {
  if (source.kind === "review") {
    return { exit: "/inicio", hrefOf: () => "/inicio" };
  }
  if (source.kind === "draft") {
    const base = `/creador/rutas/${source.routeId}`;
    return {
      exit: `${base}/vista-previa?tema=${topic}`,
      hrefOf: (n: number) => `${base}/practica/${n}`,
    };
  }
  // The route's map, and each topic under it (Platform STEP 25).
  return { exit: source.base, hrefOf: (n: number) => `${source.base}/${n}` };
}

type Answered = { ok: true; output: AnswerResult } | { ok: false };

function send(source: PlaySource, blockId: string, submission: Submission, tried: number) {
  if (source.kind === "draft") {
    return callAction("route.practice_answer", {
      routeId: source.routeId,
      blockId,
      tried,
      submission,
    }) as Promise<Answered>;
  }
  if (source.kind === "review") {
    return callAction("review.answer", {
      enrollmentId: source.enrollmentId,
      blockId,
      submission,
    }) as Promise<Answered>;
  }
  return callAction("lesson.answer", {
    enrollmentId: source.enrollmentId,
    blockId,
    submission,
  }) as Promise<Answered>;
}

function useBeats(view: PlayView, source: PlaySource) {
  const [index, setIndex] = useState(() => firstOpen(view));
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [xp, setXp] = useState({ gained: 0, route: view.xp.route });
  const [firstTry, setFirstTry] = useState(0);
  // On a draft nothing is kept on the server, so the page counts the tries and what was answered.
  const tries = useRef(new Map<string, number>());
  const answered = useRef(new Set<string>());
  const beat = view.beats[index];

  const go = useCallback((to: number) => {
    setIndex(to);
    setResult(null);
    setSubmission(null);
    setFailed(false);
    window.scrollTo({ top: 0 });
  }, []);

  const answer = async () => {
    if (!beat || !submission || busy) {
      return null;
    }
    setBusy(true);
    setFailed(false);
    try {
      const reply = await send(source, beat.id, submission, tries.current.get(beat.id) ?? 0);
      if (!reply.ok) {
        setFailed(true);
        return null;
      }
      const out = reply.output;
      tries.current.set(beat.id, out.attempts);
      answered.current.add(beat.id);
      setXp((now) => ({ gained: now.gained + out.xp.gained, route: out.xp.route }));
      if (out.correct === true && out.attempts === 1) {
        setFirstTry((n) => n + 1);
      }
      setResult(out);
      return out;
    } catch {
      setFailed(true);
      return null;
    } finally {
      setBusy(false);
    }
  };

  return {
    index,
    beat,
    go,
    submission,
    setSubmission,
    result,
    setResult,
    busy,
    failed,
    xp,
    firstTry,
    answer,
    answered,
  };
}

type Play = ReturnType<typeof useBeats>;

function useFinish(view: PlayView, source: PlaySource, play: Play) {
  const [missing, setMissing] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  // Only a saved finish shows the summary; a failed one stays on the last beat to try again.
  const finish = async () => {
    setFailed(false);
    if (source.kind === "review") {
      // A review has no gates: answering every question ends it.
      setMissing([]);
      return;
    }
    if (source.kind === "draft") {
      // The same rule the server holds a student to: every beat that gates the topic answered.
      setMissing(
        view.beats.filter((b) => b.gating && !play.answered.current.has(b.id)).map((b) => b.id),
      );
      return;
    }
    try {
      const reply = await callAction("lesson.finish", {
        enrollmentId: source.enrollmentId,
        topic: view.topicNumber,
      });
      if (reply.ok) {
        setMissing(reply.output.missing);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
  };
  return { missing, setMissing, failed, finish };
}

/** The beats, the end of the topic, and how one leads to the other. */
export function useFlow(view: PlayView, source: PlaySource) {
  const play = useBeats(view, source);
  const end = useFinish(view, source, play);
  const next = () => {
    if (play.index + 1 < view.beats.length) {
      play.go(play.index + 1);
    } else {
      end.finish().catch(() => undefined);
    }
  };
  const primary = usePrimary(play, next);
  useEnterKey(primary);
  const review = () => {
    const at = view.beats.findIndex((b) => end.missing?.includes(b.id));
    end.setMissing(null);
    play.go(Math.max(0, at));
  };
  const failed = play.failed || end.failed;
  return { play, end, next, review, done: end.missing !== null, primary, failed };
}

export type Primary = ReturnType<typeof usePrimary>;

/** Enter does what the bottom button does, unless the focus is on something Enter already uses. */
function useEnterKey(primary: Primary) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "Enter" || target.closest("textarea, button, a, input[type=range]")) {
        return;
      }
      if (!primary.disabled) {
        event.preventDefault();
        primary.run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}

/** The one button at the bottom: check what is asked, or move on. */
function usePrimary(play: Play, next: () => void) {
  const { beat, submission, result, busy } = play;
  const asks = beat ? beat.gradable || beat.gating || beat.kind === "open_answer" : false;
  if (!(beat && asks && !result)) {
    return { label: "continue", disabled: busy, run: next } as const;
  }
  return {
    label: beat.gradable ? "check" : beat.kind === "open_answer" ? "send" : "continue",
    disabled: busy || submission === null,
    run: () => {
      // What is not graded is kept, then the player moves on; a graded answer opens the sheet.
      play
        .answer()
        .then((out) => out && !beat.gradable && next())
        .catch(() => undefined);
    },
  } as const;
}
