import { CATALOG_TEXT } from "@learning-routes/core/copy/catalog";
import { ROUTE_MAP_TEXT } from "@learning-routes/core/copy/route-map";
import { BRAND, type LocaleCode, negotiateLocale } from "@learning-routes/core/locales";
import type { OwnEnrollment } from "@learning-routes/core/repos/ports";
import { useEffect, useState } from "react";
import { redirect } from "react-router";
import { AppHeader } from "../app-pages/app-header";
import { mapHref, practiceHref } from "../app-pages/enrollment-links";
import "../app-pages/app-pages.css";
import "../app-pages/my-routes.css";
import { isFromTheApp, runApiAction } from "../app-api.server";
import { frameWordsOf, useFrameWords } from "../app-pages/frame-words";
import { RouteUpdates } from "../app-pages/route-updates";
import { pageContext } from "../context";
import { ownList } from "../shell.server";
import { filled, inLocale } from "../storefront/words";
import { ButtonLink } from "../ui/button";
import { EmptyState } from "../ui/parts";
import { usePreloadRoute } from "../ui/preload-route";
import { Rising } from "../ui/rising";
import { ProgressRing, RouteCover } from "../ui/route-cover";
import { RouteFigure } from "../ui/route-figure";
import type { Route } from "./+types/mis-rutas";

// "Mis rutas", minimal, from v2's MisRutas (Platform STEP 4 §6.2).

export async function loader({ request, context }: Route.LoaderArgs) {
  const list = await ownList(context, request);
  if (!list) {
    throw redirect("/sign-in");
  }
  // Their own name comes with the list: one read of the session, not two. Accounts made by a
  // sign-in link start without one.
  return {
    ...list,
    newEnrollment: new URL(request.url).searchParams.get("nueva"),
    locale: negotiateLocale(request.headers.get("accept-language"), "es"),
    platformOrigin: context.get(pageContext).platformOrigin,
  };
}

/** Move one of their enrollments to the route's newest version. */
export async function action({ request, context }: Route.ActionArgs) {
  if (!isFromTheApp(request, context)) {
    throw new Response(null, { status: 403 });
  }
  const enrollmentId = String((await request.formData()).get("enrollment") ?? "");
  const answer = await runApiAction(context, request, "enrollment.upgrade", { enrollmentId });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  return { said: answer.body?.ok ? ("updated" as const) : ("updateFailed" as const) };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData, matches }: Route.MetaArgs) {
  const frame = frameWordsOf(matches);
  const title = loaderData && frame ? frame.appPages.myRoutes : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

const SEEN_KEY = "lr_arrived";

/** The dot arrives once per enrollment: enrolling is idempotent, so the address alone can't say. */
function useArrivingEnrollment(enrollmentId: string | null) {
  const [arriving, setArriving] = useState<string | null>(null);
  useEffect(() => {
    if (!enrollmentId) {
      return;
    }
    window.history.replaceState(window.history.state, "", "/mis-rutas");
    try {
      const seen: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
      if (!seen.includes(enrollmentId)) {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, enrollmentId]));
        setArriving(enrollmentId);
      }
    } catch {
      // Storage is off: the dot is simply there, with no arrival.
    }
  }, [enrollmentId]);
  return arriving;
}

const NEXT_BOX = { width: 1200, height: 140 };
const ITEM_BOX = { width: 1200, height: 100 };

/** The student's own line: done in green, and the gold dot where they are. */
function EnrollmentLine({
  enrollment,
  box,
  isNew = false,
}: {
  enrollment: OwnEnrollment;
  box: { width: number; height: number };
  isNew?: boolean;
}) {
  const topic = enrollment.place.number - 1;
  return (
    <RouteFigure
      lessons={enrollment.lessonsPerModule}
      seed={enrollment.routeId}
      box={box}
      done={enrollment.place.finished ? topic : topic - 1}
      here={enrollment.place.finished ? -1 : topic}
      className={isNew ? "my-route-line route-line-new" : "my-route-line"}
    />
  );
}

function topicTotal(enrollment: OwnEnrollment) {
  return enrollment.lessonsPerModule.reduce((sum, count) => sum + count, 0);
}

/** The share of the route already done, from 0 to 1. */
function shareDone(enrollment: OwnEnrollment) {
  const total = topicTotal(enrollment);
  if (enrollment.place.finished || total === 0) {
    return enrollment.place.finished ? 1 : 0;
  }
  return (enrollment.place.number - 1) / total;
}

function CarryOn({
  enrollment,
  locale,
  isNew,
}: {
  enrollment: OwnEnrollment;
  locale: LocaleCode;
  isNew: boolean;
}) {
  const frame = useFrameWords();
  const words = frame.myRoutes;
  const source = enrollment.sourceLocale;
  return (
    <section className="my-next" aria-labelledby="my-next-title">
      <RouteCover seed={enrollment.routeId} className="my-next-cover" />
      <div className="my-next-body">
        <div className="settle-2">
          <p className="my-next-line">{words.carryOn}</p>
          <h2 id="my-next-title" className="my-next-title">
            {filled(words.topicTitle, {
              n: enrollment.place.number,
              title: inLocale(enrollment.place.title, locale, source),
            })}
          </h2>
          <p className="my-next-line">
            {`${filled(words.routeWith, {
              route: inLocale(enrollment.title, locale, source),
              creator: inLocale(enrollment.creator, locale),
            })} ${filled(words.onTopic, { n: enrollment.place.number, total: topicTotal(enrollment) })}`}
          </p>
        </div>
        <div className="my-next-go settle-3">
          <ProgressRing
            share={shareDone(enrollment)}
            label={filled(words.onTopic, {
              n: enrollment.place.number,
              total: topicTotal(enrollment),
            })}
          />
          <ButtonLink href={practiceHref(enrollment)}>{frame.appPages.continue}</ButtonLink>
          <ButtonLink href={mapHref(enrollment)} emphasis="secondary">
            {ROUTE_MAP_TEXT[locale].map}
          </ButtonLink>
        </div>
        <EnrollmentLine enrollment={enrollment} box={NEXT_BOX} isNew={isNew} />
      </div>
    </section>
  );
}

function MyRoute({
  enrollment,
  locale,
  isNew,
}: {
  enrollment: OwnEnrollment;
  locale: LocaleCode;
  isNew: boolean;
}) {
  const frame = useFrameWords();
  const words = { ...frame.appPages, ...frame.myRoutes };
  const title = inLocale(enrollment.title, locale, enrollment.sourceLocale);
  const { finished, number, title: topic } = enrollment.place;
  const creator = filled(CATALOG_TEXT[locale].withCreator, {
    creator: inLocale(enrollment.creator, locale),
  });
  return (
    <li className="my-route">
      <RouteCover seed={enrollment.routeId} title={title} className="my-route-cover" />
      <div className="my-route-words">
        <h3 className="my-route-title">{title}</h3>
        <p className="my-route-line-words">
          {`${creator}. `}
          {finished ? (
            <span className="my-route-finished">{words.routeFinished}</span>
          ) : topic ? (
            filled(words.onTopic, { n: number, total: topicTotal(enrollment) })
          ) : null}
        </p>
      </div>
      <div className="my-route-go">
        {finished || topic ? (
          <ButtonLink
            href={practiceHref(enrollment)}
            emphasis={finished ? "secondary" : "primary"}
            size="small"
            aria-label={`${finished ? words.review : words.continue}: ${title}`}
          >
            {finished ? words.review : words.continue}
          </ButtonLink>
        ) : null}
        <ButtonLink
          href={mapHref(enrollment)}
          emphasis="secondary"
          size="small"
          aria-label={`${ROUTE_MAP_TEXT[locale].map}: ${title}`}
        >
          {ROUTE_MAP_TEXT[locale].map}
        </ButtonLink>
      </div>
      <EnrollmentLine enrollment={enrollment} box={ITEM_BOX} isNew={isNew} />
    </li>
  );
}

export default function MisRutas({ loaderData, actionData }: Route.ComponentProps) {
  const frame = useFrameWords();
  usePreloadRoute("routes/tema");
  const { enrollments, teaches, locale, platformOrigin, newEnrollment, name } = loaderData;
  const arriving = useArrivingEnrollment(newEnrollment);
  const words = { ...frame.appPages, ...frame.myRoutes };
  const catalog = `${platformOrigin}/${locale}/explorar`;
  // A route with no topics yet has nowhere to carry on to.
  const next = enrollments.find(({ place }) => !place.finished && place.title !== null);
  return (
    <div className="desk opening">
      <AppHeader locale={locale} place="learn" teaches={teaches} />
      <main className="app-page my-page moment">
        <div className="my-top">
          <h1 className="app-title">
            <Rising text={name ? filled(words.hello, { name }) : words.myRoutes} />
          </h1>
          {teaches ? (
            <nav aria-label={words.modeLabel} className="settle-1">
              <ul className="app-modes">
                <li>
                  <a className="app-mode" aria-current="page" href="/mis-rutas">
                    {words.learn}
                  </a>
                </li>
                <li>
                  <a className="app-mode" href="/creador/asistente">
                    {words.teach}
                  </a>
                </li>
              </ul>
            </nav>
          ) : null}
        </div>
        <RouteUpdates enrollments={enrollments} said={actionData?.said} locale={locale} />
        {enrollments.length === 0 ? (
          <EmptyState
            title={words.emptyTitle}
            action={<ButtonLink href={catalog}>{words.exploreRoutes}</ButtonLink>}
          >
            {words.emptyBody}
          </EmptyState>
        ) : (
          <>
            {next ? (
              <CarryOn enrollment={next} locale={locale} isNew={next.enrollmentId === arriving} />
            ) : null}
            <section aria-labelledby="my-all" className="settle-4">
              <h2 id="my-all" className="my-all-title">
                {words.yourRoutes}
              </h2>
              <ul className="my-routes">
                {enrollments.map((enrollment) => (
                  <MyRoute
                    key={enrollment.enrollmentId}
                    enrollment={enrollment}
                    locale={locale}
                    isNew={enrollment.enrollmentId === arriving}
                  />
                ))}
              </ul>
            </section>
            <a className="text-link" href={catalog}>
              {words.exploreMore}
            </a>
          </>
        )}
      </main>
    </div>
  );
}
