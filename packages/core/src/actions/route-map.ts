import * as z from "zod";
import { placeInRoute } from "../content/lesson-view";
import type { LocalizedText } from "../localized-text";
import { defineAction, inSpace } from "./define";
import { ownReading } from "./enrollments";

// A learner's whole route at a glance, for its map: every module and topic by name, which are
// done, where they are, and which modules they cannot open yet. No content travels here.

export interface RouteMapTopic {
  /** Its place in the route, from 1: the number the reading and the player open it by. */
  number: number;
  title: LocalizedText;
  done: boolean;
}

export interface RouteMapView {
  routeTitle: LocalizedText;
  sourceLocale: string;
  brandColor: string | null;
  /** The topic the learner carries on with. */
  current: number;
  finished: boolean;
  modules: { title: LocalizedText; locked: boolean; topics: RouteMapTopic[] }[];
}

export const enrollmentMap = defineAction({
  name: "enrollment.map",
  kind: "query",
  description:
    "The map of a route you are enrolled in: its modules and topics by name, which you finished and where you are.",
  input: z.strictObject({ enrollmentId: z.uuid() }),
  target: (input) => ({ kind: "enrollment", id: input.enrollmentId }),
  run: async (ctx, input, given): Promise<RouteMapView> => {
    const { spaceId } = inSpace(given);
    const { enrollment, snapshot, space } = await ownReading(
      ctx.repos,
      spaceId,
      input.enrollmentId,
      ctx.actor.userId,
    );
    const records = await ctx.repos.learning.progress(spaceId, enrollment.id);
    const done = new Set(records.filter((r) => r.status === "completed").map((r) => r.lessonId));
    const place = placeInRoute(snapshot, [...done]);
    let number = 0;
    return {
      routeTitle: snapshot.route.title,
      sourceLocale: snapshot.route.sourceLocale,
      brandColor: space.brandColor ?? null,
      current: place.number,
      finished: place.finished,
      modules: snapshot.modules.map((module, index) => ({
        title: module.title,
        // As the reading has it: a paid route opens its first module to everyone.
        locked: snapshot.route.pricing === "paid" && index > 0,
        topics: snapshot.lessons
          .filter((lesson) => lesson.moduleId === module.id)
          .map((lesson) => {
            number += 1;
            return { number, title: lesson.title, done: done.has(lesson.id) };
          }),
      })),
    };
  },
});
