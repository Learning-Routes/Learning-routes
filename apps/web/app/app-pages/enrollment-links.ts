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
