import type { PlayView } from "@learning-routes/core/actions/player";
import { UNLOCK_TEXT } from "@learning-routes/core/copy/unlock";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import newsreader from "@learning-routes/design-tokens/fonts/Newsreader-latin.woff2?url";
import { useEffect, useState } from "react";
import { data, redirect } from "react-router";
import { askApi, runApiAction } from "../app-api.server";
import { type Offer, Unlock } from "../app-pages/unlock";
import { pageContext } from "../context";
import { placeOf } from "../enrollment-at.server";
import { OwnHosts, ownHostsOf } from "../own-hosts";
import { Player } from "../player/player.client";
import { PlayerShell } from "../player/player-shell";
import { playerWords } from "../player/player-words.server";
import { inLocale } from "../storefront/words";
import { lessonPage } from "../surface";
import type { Route } from "./+types/tema";

// A topic in the player (Platform STEP 12). The server sends the beats without their answers; the
// player draws in the browser only, after the first paint, so the creator's colour and every moving
// part are set through the CSSOM, which the strict CSP allows, and never as inline style.

export const handle = lessonPage;

// The reading face, asked for with the page: the player names it, and the text waits less for it.
export const links: Route.LinksFunction = () => [
  { rel: "preload", href: newsreader, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const topic = Number(params.n);
  if (!Number.isInteger(topic) || topic < 1) {
    throw data(null, { status: 404 });
  }
  const place = await placeOf(params, context, request, topic);
  const answer = await runApiAction<PlayView>(context, request, "lesson.play", {
    enrollmentId: place.enrollmentId,
    topic,
  });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  if (!answer.body?.output) {
    throw data(null, {
      status: answer.status === 429 || answer.status >= 500 ? answer.status : 404,
    });
  }
  const view = answer.body.output;
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  if (view.locked) {
    // A topic of a module not paid for: what opens it, with Polar's prices.
    const offers =
      (await askApi<{ offers?: Offer[] }>(context, request, "/api/billing/offers")).body?.offers ??
      [];
    return { locked: true as const, view, place, locale, offers, unlock: UNLOCK_TEXT[locale] };
  }
  const { contentOrigin } = context.get(pageContext);
  return {
    locked: false as const,
    ownHosts: ownHostsOf(context.get(pageContext)),
    view,
    place,
    locale,
    words: playerWords(locale),
    runner: contentOrigin ? `${contentOrigin}/run/js` : null,
  };
}

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-store",
  // A speaking beat listens through the browser's own speech recognition, which may send the audio
  // to the browser maker's service to turn it into text. The page itself uploads nothing.
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(self), payment=(), usb=()",
});

export function meta({ loaderData }: Route.MetaArgs) {
  const title = loaderData
    ? inLocale(loaderData.view.title, loaderData.locale, loaderData.view.sourceLocale)
    : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

export default function Tema({ loaderData }: Route.ComponentProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (loaderData.locked) {
    const { unlock, locale, offers, place, view } = loaderData;
    return (
      <main className="desk opening unlock-page">
        <nav className="unlock-bar">
          <a className="unlock-back" href={place.base}>
            {unlock.backToMap}
          </a>
        </nav>
        <article className="unlock-frame">
          <p className="unlock-route">{inLocale(view.routeTitle, locale, view.sourceLocale)}</p>
          <Unlock
            words={unlock}
            locale={locale}
            offers={offers}
            back={`${place.base}/${view.topicNumber}`}
          />
        </article>
      </main>
    );
  }
  const { view, place, locale, words, runner, ownHosts } = loaderData;
  if (!mounted) {
    return <PlayerShell view={view} locale={locale} opening={words.lesson.practice.opening} />;
  }
  return (
    <OwnHosts value={ownHosts}>
      <Player
        view={view}
        source={{ kind: "enrollment", enrollmentId: place.enrollmentId, base: place.base }}
        locale={locale}
        words={words}
        runner={runner}
      />
    </OwnHosts>
  );
}
