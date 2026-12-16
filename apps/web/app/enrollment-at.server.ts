import { isLocale, type LocaleCode } from "@learning-routes/core/locales";
import { PLATFORM_ROUTES, paths, type RouteRef, routeRef } from "@learning-routes/core/paths";
import type { OwnEnrollment } from "@learning-routes/core/repos/own-enrollment";
import { data, type RouterContextProvider, redirect } from "react-router";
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

export interface LearnAddress {
  lang: LocaleCode;
  ref: RouteRef;
  space: string;
  /** The address this page answers at; any other spelling of it moves there. */
  canonical: string;
}

/**
 * The route a learning address names, or null when it names none: a language that is not one,
 * or a route asked for without the space it lives in.
 */
export function learnAddressOf(params: Params, topic?: number): LearnAddress | null {
  const { lang, route } = params;
  const space = params.space ?? (route === undefined ? undefined : PLATFORM_ROUTES[route]);
  if (!lang || !isLocale(lang) || !route || !space) {
    return null;
  }
  const ref = routeRef(space, route);
  const canonical = topic === undefined ? paths.map(lang, ref) : paths.topic(lang, ref, topic);
  return { lang, ref, space, canonical };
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
  if (params.enrollmentId !== undefined) {
    const list = await ownEnrollments(context, request);
    // An old address: moved, for good, to the route's own.
    const found = list.find((each) => each.enrollmentId === params.enrollmentId);
    if (!found) {
      throw new Response(null, { status: 404 });
    }
    const lang: LocaleCode = "es";
    const ref = routeRef(found.spaceSlug, found.routeSlug);
    throw redirect(topic === undefined ? paths.map(lang, ref) : paths.topic(lang, ref, topic), 301);
  }
  const address = learnAddressOf(params, topic);
  if (address === null) {
    throw data(null, { status: 404 });
  }
  const { lang, ref, space, canonical } = address;
  // Another language's words, or a platform route spelled with its space: one address each.
  if (new URL(request.url).pathname !== canonical) {
    throw redirect(canonical, 301);
  }
  const list = await ownEnrollments(context, request);
  const found = list.find((each) => each.spaceSlug === space && each.routeSlug === params.route);
  if (!found) {
    // Not enrolled: the route's page says what it is and how to start.
    throw redirect(paths.route(lang, ref));
  }
  return { enrollmentId: found.enrollmentId, base: paths.map(lang, ref) };
}
