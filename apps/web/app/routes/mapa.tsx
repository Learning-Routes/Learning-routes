import type { RouteMapView } from "@learning-routes/core/actions/route-map";
import { ROUTE_MAP_TEXT } from "@learning-routes/core/copy/route-map";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import { data, redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import "../app-pages/app-pages.css";
import "../route-map/route-map.css";
import { AppHeader } from "../app-pages/app-header";
import { drawRouteMap } from "../route-map/drawing.server";
import { RouteMap } from "../route-map/route-map";
import { filled, inLocale } from "../storefront/words";
import { ButtonLink } from "../ui/button";
import type { Route } from "./+types/mapa";

// A route's map: the whole of it on one page, what is done, where the learner is and what is
// ahead. The drawing is worked out here, on the server, and arrives as plain shapes.

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const answer = await runApiAction<RouteMapView>(context, request, "enrollment.map", {
    enrollmentId: params.enrollmentId,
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
  const topics = view.modules.flatMap((module) => module.topics);
  const at = `/mis-rutas/${params.enrollmentId}`;
  return {
    locale,
    title: inLocale(view.routeTitle, locale, view.sourceLocale),
    done: topics.filter((topic) => topic.done).length,
    total: topics.length,
    carryOn: view.finished || topics.length === 0 ? null : `${at}/tema/${view.current}`,
    drawing: drawRouteMap(view, locale, ROUTE_MAP_TEXT[locale], (topic) => `${at}?tema=${topic}`),
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  const words = ROUTE_MAP_TEXT[loaderData?.locale ?? "es"];
  return [
    { title: `${words.map}: ${loaderData?.title ?? ""} · ${BRAND}` },
    { name: "robots", content: "noindex" },
  ];
}

const LEGEND = ["done", "here", "ahead", "locked"] as const;

export default function Mapa({ loaderData }: Route.ComponentProps) {
  const { locale, title, done, total, carryOn, drawing } = loaderData;
  const words = ROUTE_MAP_TEXT[locale];
  return (
    <div className="desk opening">
      <AppHeader locale={locale} place="learn" />
      <main className="app-page rm-page">
        <header className="rm-head">
          <div>
            <h1>{title}</h1>
            <p>{carryOn ? filled(words.topicsDone, { done, total }) : words.finished}</p>
          </div>
          {carryOn ? <ButtonLink href={carryOn}>{words.carryOn}</ButtonLink> : null}
        </header>
        <RouteMap drawing={drawing} words={words} />
        <footer className="rm-foot">
          <ul className="rm-legend">
            {LEGEND.map((state) => (
              <li key={state}>
                <i className={`is-${state}`} aria-hidden="true" />
                {words[state]}
              </li>
            ))}
          </ul>
          <p className="rm-hint">{words.hint}</p>
        </footer>
      </main>
    </div>
  );
}
