import * as z from "zod";
import { lessonView } from "../content/lesson-view";
import { fromLearner } from "../content/player-view";
import type { Snapshot } from "../content/snapshot";
import { grade } from "../learning/grader";
import { detailOf, explanationOf, revealsSolution, solutionOf } from "../learning/player-feedback";
import { type Ctx, defineAction, inSpace } from "./define";
import { lessonAt, playBeat } from "./play-beat";
import { type AnswerResult, outlineOf, type PlayView } from "./player";
import { refused, unwrap } from "./results";

// A draft's practice, for those who make the route: the same player a student gets, on what is
// not published yet. Answers are graded like a student's and kept nowhere, so trying it changes
// nothing; nothing is locked, as on the draft's reading page.

async function openDraft(ctx: Ctx, spaceId: string, routeId: string) {
  const draft = unwrap(await ctx.repos.routeDrafts.get(spaceId, routeId));
  return { ...draft, route: { ...draft.route, pricing: "free" as const } } as Snapshot;
}

export const routePractice = defineAction({
  name: "route.practice",
  kind: "query",
  description:
    "A topic of a route's draft as the student's player shows it, to try before publishing.",
  input: z.strictObject({ routeId: z.uuid(), topic: z.int().positive().max(10_000) }),
  target: (input) => ({ kind: "route", id: input.routeId }),
  async run(ctx, input, given): Promise<PlayView> {
    const { spaceId } = inSpace(given);
    const draft = await openDraft(ctx, spaceId, input.routeId);
    const space = unwrap(await ctx.repos.spaces.get(spaceId));
    const view = lessonView(draft, input.topic, { spaceId, kind: "d", creator: space.name });
    if (view === null || !lessonAt(draft, view.topicNumber)) {
      throw refused("not_found");
    }
    return {
      routeTitle: view.routeTitle,
      sourceLocale: view.sourceLocale,
      title: view.title,
      moduleNumber: view.moduleNumber,
      moduleTitle: view.moduleTitle,
      topicNumber: view.topicNumber,
      topicTotal: view.topicTotal,
      outline: outlineOf(draft, [], view.topicNumber, view.moduleNumber - 1),
      beats: view.blocks.map((block) => playBeat(block, null)),
      xp: { topic: 0, route: 0 },
      brandColor: space.brandColor ?? null,
      locked: false,
      done: false,
      next: view.next,
    };
  },
});

export const routePracticeAnswer = defineAction({
  name: "route.practice_answer",
  kind: "query",
  description:
    "Grade one answer to a block of a route's draft, as a student's would be, without keeping it.",
  input: z.strictObject({
    routeId: z.uuid(),
    blockId: z.uuid(),
    // The tries before this one on the page, so the answer shows when a student's would.
    tried: z.int().nonnegative().max(100),
    submission: z
      .record(z.string(), z.unknown())
      .refine((s) => JSON.stringify(s).length <= 8000, "too large"),
  }),
  target: (input) => ({ kind: "route", id: input.routeId }),
  async run(ctx, input, given): Promise<AnswerResult> {
    const { spaceId } = inSpace(given);
    const draft = await openDraft(ctx, spaceId, input.routeId);
    const block = draft.blocks.find((b) => b.id === input.blockId);
    if (!block) {
      throw refused("not_found");
    }
    const data = block.data as Record<string, unknown>;
    const submission = fromLearner(block.id, block.kind, data, input.submission);
    const grading = grade({ type: block.kind, ...data }, submission);
    const attempts = input.tried + 1;
    return {
      correct: grading.correct,
      score: grading.score,
      attempts,
      explanation: explanationOf(block.kind, data, input.submission, grading.correct),
      detail: detailOf(block.id, block.kind, data, submission, grading.detail),
      solution: revealsSolution(grading.correct, attempts)
        ? solutionOf(block.id, block.kind, data)
        : null,
      xp: { gained: 0, topic: 0, route: 0 },
    };
  },
});
