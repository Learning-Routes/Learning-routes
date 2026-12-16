import { isLocale, type LocaleCode } from "@learning-routes/core/locales";
import { paths, routeRef } from "@learning-routes/core/paths";
import type { OwnEnrollment } from "@learning-routes/core/repos/own-enrollment";
import { type RouterContextProvider, redirect } from "react-router";
import { runApiAction } from "./app-api.server";

// Which of the learner's enrollments an address names (Platform STEP 25). The new addresses name a
// route, never an enrollment: the learner has at most one per route, found from their session.
// The old /mis-rutas/<id>/… addresses still name one, and answer 301 to the new address.

type Context = Readonly<RouterContextProvider>;
interface Params {
  enrollmentId?: string;
  lang?: string;
  space?: string;
  route?: string;
}

export interface Place {
  enrollmentId: string;
  /** The route's map, as the learner's address names it; topics hang under it. */
  base: string;
}

async function ownEnrollments(context: Context, request: Request): Promise<OwnEnrollment[]> {
  const answer = await runApiAction<{ enrollments: OwnEnrollment[] }>(
    context,
    request,
    "enrollment.list",
    {},
  );
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  return answer.body?.output?.enrollments ?? [];
}

/** The enrollment and the address it lives under; a redirect when there is none to show. */
export async function placeOf(
  params: Params,
  context: Context,
  request: Request,
  topic?: number,
): Promise<Place> {
  const list = await ownEnrollments(context, request);
  if (params.enrollmentId !== undefined) {
    // An old address: moved, for good, to the route's own.
    const found = list.find((each) => each.enrollmentId === params.enrollmentId);
    if (!found) {
      throw new Response(null, { status: 404 });
    }
    const lang: LocaleCode = "es";
    const ref = routeRef(found.spaceSlug, found.routeSlug);
    throw redirect(topic === undefined ? paths.map(lang, ref) : paths.topic(lang, ref, topic), 301);
  }
  const lang = params.lang && isLocale(params.lang) ? params.lang : "es";
  const ref = routeRef(params.space ?? "", params.route ?? "");
  const found = list.find(
    (each) => each.spaceSlug === params.space && each.routeSlug === params.route,
  );
  if (!found) {
    // Not enrolled: the route's page says what it is and how to start.
    throw redirect(paths.route(lang, ref));
  }
  return { enrollmentId: found.enrollmentId, base: paths.map(lang, ref) };
}
