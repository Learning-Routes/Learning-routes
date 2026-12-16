import type { RouteMapView } from "@learning-routes/core/actions/route-map";
import { ROUTE_MAP_TEXT, type RouteMapText } from "@learning-routes/core/copy/route-map";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import { data, redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import { placeOf } from "../enrollment-at.server";
import "../route-map/route-map.css";
import { usePageWords } from "../page-words";
import { pageWords } from "../page-words.server";
import { RouteMap } from "../route-map/route-map";
import type { Scene } from "../route-map/scene";
import { routeScene } from "../route-map/scene.server";
import { filled, inLocale } from "../storefront/words";
import { ButtonLink } from "../ui/button";
import type { Route } from "./+types/mapa";

// A route's map, full screen: the whole route on one page, what is done, where the learner is
// and what is ahead, with the way to carry on always at hand. The server places the drawing.

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const place = await placeOf(params, context, request);
  const answer = await runApiAction<RouteMapView>(context, request, "enrollment.map", {
    enrollmentId: place.enrollmentId,
  });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  const view = answer.body?.output;
  if (!view) {
    // Not found is an answer; a limit or an outage is not, and must not look like one.
    throw data(null, {
      status: answer.status === 429 || answer.status >= 500 ? answer.status : 404,
    });
  }
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  const words = ROUTE_MAP_TEXT[locale];
  const at = place.base;
  const scene = routeScene(view, locale, words, (topic) => `${at}/${topic}`);
  const topics = view.modules.flatMap((module) => module.topics);
  const count = (forms: RouteMapText["modules"], n: number) =>
    filled(n === 1 ? forms.one : forms.other, { count: n });
  const done = topics.filter((topic) => topic.done).length;
  return {
    pageWords: pageWords(locale, "routeMap"),
    locale,
    at,
    title: inLocale(view.routeTitle, locale, view.sourceLocale),
    size: `${count(words.modules, view.modules.length)} · ${count(words.topics, topics.length)}`,
    done,
    total: topics.length,
    scene,
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  const words = loaderData?.pageWords?.routeMap;
  // No words when the loader failed: the page is titled with the name alone.
  return [
    { title: words ? `${words.map}: ${loaderData?.title ?? ""} · ${BRAND}` : BRAND },
    { name: "robots", content: "noindex" },
  ];
}

const LOCATE = (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="3.5" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    <circle cx="12" cy="12" r="8" />
  </svg>
);

/** Where the learner carries on: the topic they are on, and the way into it. */
function CarryOn({ scene, words, at }: { scene: Scene; words: RouteMapText; at: string }) {
  const here = scene.carryOn;
  return (
    <div className="jm-overlay jm-card jm-glass" data-journey-overlay>
      <div className="jm-card__text">
        <span className="jm-card__eyebrow">{here ? here.eyebrow : words.finished}</span>
        <span className="jm-card__title">{here ? here.title : words.finished}</span>
      </div>
      {here ? (
        <button
          type="button"
          className="jm-iconbtn"
          data-map-action="locate"
          aria-label={words.whereIAm}
          title={words.whereIAm}
        >
          {LOCATE}
        </button>
      ) : null}
      <ButtonLink href={here ? here.href : at} size="small">
        {here ? words.carryOn : words.listView}
      </ButtonLink>
    </div>
  );
}

const LEGEND = [
  ["done", "jm-legend__mark--done"],
  ["here", "jm-legend__mark--current"],
  ["ahead", ""],
  ["locked", "jm-legend__mark--locked"],
] as const;

export default function Mapa({ loaderData }: Route.ComponentProps) {
  const words = usePageWords("routeMap");
  const { at, title, size, done, total, scene } = loaderData;
  const percent = total > 0 ? Math.round((100 * done) / total) : 0;
  return (
    <>
      <header id="journey-topbar" className="site-header jm-topbar">
        <a href="/mis-rutas">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {words.back}
        </a>
        <span className="jm-counter">
          <span className="jm-counter__text">
            {filled(words.progress, { done, total, percent })}
          </span>
          <svg
            className="jm-counter__track"
            viewBox="0 0 100 3"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect className="jm-counter__fill" width={percent} height={3} rx={1.5} />
          </svg>
        </span>
      </header>
      <RouteMap scene={scene} words={words} title={title} size={size}>
        <ul
          className="jm-overlay jm-legend jm-glass"
          data-journey-overlay
          aria-label={words.legend}
        >
          {LEGEND.map(([key, mark]) => (
            <li key={key}>
              <i className={`jm-legend__mark ${mark}`.trim()} aria-hidden="true" />
              {words[key]}
            </li>
          ))}
        </ul>
        <CarryOn scene={scene} words={words} at={at} />
        <div className="jm-overlay jm-bar jm-glass" data-journey-overlay>
          <a className="jm-bar__list" href="/mis-rutas">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2 4h12M2 8h12M2 12h12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            {words.listView}
          </a>
          <span className="jm-bar__rule" aria-hidden="true" />
          <button type="button" data-map-action="zoomOut" aria-label={words.zoomOut}>
            −
          </button>
          <button type="button" data-map-action="zoomIn" aria-label={words.zoomIn}>
            +
          </button>
          <button type="button" data-map-action="fit" aria-label={words.fit}>
            {words.fitShort}
          </button>
        </div>
      </RouteMap>
    </>
  );
}
