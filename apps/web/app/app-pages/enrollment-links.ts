import type { LocaleCode } from "@learning-routes/core/locales";
import { paths, routeRef } from "@learning-routes/core/paths";
import type { OwnEnrollment } from "@learning-routes/core/repos/ports";

// A learner's links into a route, by the route's own address (Platform STEP 25): no enrollment id.

const refOf = (enrollment: OwnEnrollment) => routeRef(enrollment.spaceSlug, enrollment.routeSlug);

/** "Seguir" opens the topic itself, in the player; a finished route opens its map to review. */
export function practiceHref(enrollment: OwnEnrollment, lang: LocaleCode = "es") {
  return enrollment.place.finished
    ? paths.map(lang, refOf(enrollment))
    : paths.topic(lang, refOf(enrollment), enrollment.place.number);
}

/** The route's map: every module and topic as one path. */
export function mapHref(enrollment: OwnEnrollment, lang: LocaleCode = "es") {
  return paths.map(lang, refOf(enrollment));
}

export function topicTotal(enrollment: OwnEnrollment) {
  return enrollment.lessonsPerModule.reduce((sum, count) => sum + count, 0);
}

/** The share of the route already done, from 0 to 1. */
export function shareDone(enrollment: OwnEnrollment) {
  const total = topicTotal(enrollment);
  if (enrollment.place.finished || total === 0) {
    return enrollment.place.finished ? 1 : 0;
  }
  return (enrollment.place.number - 1) / total;
}
