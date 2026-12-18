import * as z from "zod";
import { isModuleLocked, lessonBlockOf } from "../content/lesson-view";
import { fromLearner } from "../content/player-view";
import type { Snapshot } from "../content/snapshot";
import { fsrsRating, newAttempt, recordSubmission } from "../learning/attempt";
import { grade } from "../learning/grader";
import { detailOf, explanationOf, revealsSolution, solutionOf } from "../learning/player-feedback";
import type { Sale } from "../repos/enrollment-reading";
import { defineAction, inSpace } from "./define";
import { ownReading } from "./enrollments";
import { playBeat } from "./play-beat";
import { type AnswerResult, answerableBlock, type PlayView } from "./player";
import { schedule } from "./player-progress";

// The day's review (roadmap 4, the tutor along the way): the questions a learner already answered
// in a route come back when the review schedule says they are due, the hardest sooner. Answering
// one reschedules it and changes nothing in the route's progress.

/** At most this many questions in one review: a few minutes, not an exam. */
export const REVIEW_SIZE = 10;

export interface ReviewSession {
  /** The due questions as the player shows them; empty when nothing is due. */
  view: PlayView;
}

type Ctx = Parameters<typeof reviewToday.run>[0];

/** The gradable blocks the learner can open: every module they may read. */
function reviewable(snapshot: Snapshot, paid: boolean, sale: Sale) {
  const open = new Set(
    snapshot.modules
      .filter((_, index) => !isModuleLocked(sale, index, paid))
      .map((module) => module.id),
  );
  const lessons = new Set(
    snapshot.lessons.filter((lesson) => open.has(lesson.moduleId)).map((lesson) => lesson.id),
  );
  return snapshot.blocks.filter(
    (block) =>
      lessons.has(block.lessonId) && grade({ type: block.kind, ...block.data }, {}).gradable,
  );
}

async function dueBeats(ctx: Ctx, spaceId: string, enrollmentId: string) {
  const own = await ownReading(ctx.repos, spaceId, enrollmentId, ctx.actor.userId);
  const { snapshot, paid, sale } = own;
  const blocks = reviewable(snapshot, paid, sale);
  const due = await ctx.repos.learning.dueItems(
    spaceId,
    ctx.actor.userId,
    blocks.map((block) => block.id),
    ctx.clock.now(),
    REVIEW_SIZE,
  );
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const beats = due.flatMap((id) => {
    const block = byId.get(id);
    return block ? [playBeat(lessonBlockOf(snapshot, block, { kind: "p", spaceId }), null)] : [];
  });
  return { ...own, beats };
}

export const reviewToday = defineAction({
  name: "review.today",
  kind: "query",
  description:
    "The questions of your own enrollment that are due for review today, as the player shows them, without their answers.",
  input: z.strictObject({ enrollmentId: z.uuid() }),
  target: (input) => ({ kind: "enrollment", id: input.enrollmentId }),
  run: async (ctx, input, given): Promise<ReviewSession> => {
    const { spaceId } = inSpace(given);
    const { snapshot, space, beats } = await dueBeats(ctx, spaceId, input.enrollmentId);
    return {
      view: {
        routeTitle: snapshot.route.title,
        sourceLocale: snapshot.route.sourceLocale,
        title: snapshot.route.title,
        moduleNumber: 0,
        moduleTitle: snapshot.route.title,
        topicNumber: 0,
        topicTotal: 0,
        outline: [],
        beats,
        xp: { topic: 0, route: 0 },
        brandColor: space.brandColor ?? null,
        locked: false,
        done: false,
        next: null,
      },
    };
  },
});

export const reviewAnswer = defineAction({
  name: "review.answer",
  kind: "mutation",
  description:
    "Answer one question of your own enrollment's review: it is graded and scheduled again, and the route's progress does not change.",
  input: z.strictObject({
    enrollmentId: z.uuid(),
    blockId: z.uuid(),
    // Bounded like lesson.answer's: a submission is a few choices, never a document.
    submission: z
      .record(z.string(), z.unknown())
      .refine((s) => JSON.stringify(s).length <= 8000, "too large"),
  }),
  target: (input) => ({ kind: "enrollment", id: input.enrollmentId }),
  async run(ctx, input, given): Promise<AnswerResult> {
    const { spaceId } = inSpace(given);
    const userId = ctx.actor.userId;
    const { snapshot, paid, sale } = await ownReading(
      ctx.repos,
      spaceId,
      input.enrollmentId,
      userId,
    );
    const block = answerableBlock(snapshot, input.blockId, paid, sale);
    const data = block.data as Record<string, unknown>;
    const submission = fromLearner(block.id, block.kind, data, input.submission);
    const grading = grade({ type: block.kind, ...data }, submission);
    const now = ctx.clock.now();
    const attempt = recordSubmission(newAttempt(block.kind), {
      payload: submission,
      grading,
      complete: true,
      now,
    });
    if (grading.gradable) {
      await ctx.repos.transaction((repos) =>
        schedule(repos, spaceId, userId, block.id, fsrsRating(attempt), now),
      );
    }
    return {
      correct: grading.correct,
      score: grading.score,
      attempts: attempt.attempts,
      explanation: explanationOf(block.kind, data, input.submission, grading.correct),
      detail: detailOf(block.id, block.kind, data, submission, grading.detail),
      solution: revealsSolution(grading.correct, attempt.attempts)
        ? solutionOf(block.id, block.kind, data)
        : null,
      xp: { gained: 0, topic: 0, route: 0 },
    };
  },
});
