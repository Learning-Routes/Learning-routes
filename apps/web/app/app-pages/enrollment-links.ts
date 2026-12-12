import type { OwnEnrollment } from "@learning-routes/core/repos/ports";

/** "Seguir" opens the topic itself, in the player; a finished route opens its page to review. */
export function practiceHref(enrollment: OwnEnrollment) {
  const base = `/mis-rutas/${enrollment.enrollmentId}`;
  return enrollment.place.finished ? base : `${base}/tema/${enrollment.place.number}`;
}

/** The route's map: every module and topic as one path. */
export function mapHref(enrollment: OwnEnrollment) {
  return `/mis-rutas/${enrollment.enrollmentId}/mapa`;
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
