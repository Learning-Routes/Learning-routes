import type { LocaleCode } from "@learning-routes/core/locales";
import type { OwnEnrollment } from "@learning-routes/core/repos/ports";
import { useEffect, useState } from "react";
import { usePageWords } from "../page-words";
import { filled, inLocale } from "../storefront/words";
import { ButtonLink } from "../ui/button";
import { ProgressRing, RouteCover } from "../ui/route-cover";
import { RouteFigure } from "../ui/route-figure";
import { mapHref, practiceHref, shareDone, topicTotal } from "./enrollment-links";
import { useFrameWords } from "./frame-words";

// The learner's own routes on Inicio (Platform STEP 23, with what was "Mis rutas"): the topic to
// carry on with, drawn on its own line, and every route with its line, Seguir and Mapa.

const SEEN_KEY = "lr_arrived";

/** The dot arrives once per enrollment: enrolling is idempotent, so the address alone can't say. */
export function useArrivingEnrollment(enrollmentId: string | null) {
  const [arriving, setArriving] = useState<string | null>(null);
  useEffect(() => {
    if (!enrollmentId) {
      return;
    }
    window.history.replaceState(window.history.state, "", "/inicio");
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

export function CarryOn({
  enrollment,
  locale,
  isNew,
}: {
  enrollment: OwnEnrollment;
  locale: LocaleCode;
  isNew: boolean;
}) {
  const routeMapWords = usePageWords("routeMap");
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
            {routeMapWords.map}
          </ButtonLink>
        </div>
        <EnrollmentLine enrollment={enrollment} box={NEXT_BOX} isNew={isNew} />
      </div>
    </section>
  );
}

export function MyRoute({
  enrollment,
  locale,
  isNew,
}: {
  enrollment: OwnEnrollment;
  locale: LocaleCode;
  isNew: boolean;
}) {
  const catalogWords = usePageWords("catalog");
  const routeMapWords = usePageWords("routeMap");
  const frame = useFrameWords();
  const words = { ...frame.appPages, ...frame.myRoutes };
  const title = inLocale(enrollment.title, locale, enrollment.sourceLocale);
  const { finished, number, title: topic } = enrollment.place;
  const creator = filled(catalogWords.withCreator, {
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
          aria-label={`${routeMapWords.map}: ${title}`}
        >
          {routeMapWords.map}
        </ButtonLink>
      </div>
      <EnrollmentLine enrollment={enrollment} box={ITEM_BOX} isNew={isNew} />
    </li>
  );
}
