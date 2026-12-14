import type { LessonBlock } from "../content/lesson-view";
import { forLearner, gates } from "../content/player-view";
import type { Snapshot } from "../content/snapshot";
import { answerable, grade } from "../learning/grader";

// What the player and the draft's practice share: a block as a beat, and a topic's lesson by number.

export interface PlayBeat {
  id: string;
  kind: string;
  data: Record<string, unknown>;
  /** The Markdown fields as trees by locale, parsed on the server like the reading page's. */
  md: LessonBlock["md"];
  gradable: boolean;
  gating: boolean;
  /** An interactive block's creation on the content host, as a path the API makes whole. */
  frame?: string;
  /** What the learner already did here: null when they have not answered. */
  state: { correct: boolean | null; attempts: number; done: boolean } | null;
}

/** A block as the player gets it: without its answers, with what the learner already did. */
export function playBeat(block: LessonBlock, state: PlayBeat["state"]): PlayBeat {
  return {
    id: block.id,
    kind: block.kind,
    data: forLearner(block.id, block.kind, block.data),
    md: block.md,
    ...(block.frame ? { frame: block.frame } : {}),
    gradable: grade({ type: block.kind, ...block.data }, {}).gradable,
    gating: gates(block.kind) && answerable({ type: block.kind, ...block.data }),
    state,
  };
}

/** The id of a route's lesson by its number, counted across modules in order. */
export function lessonAt(snapshot: Snapshot, number: number) {
  const ordered = snapshot.modules.flatMap((m) =>
    snapshot.lessons.filter((l) => l.moduleId === m.id),
  );
  return ordered[number - 1]?.id;
}
