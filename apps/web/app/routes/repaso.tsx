import type { ReviewSession } from "@learning-routes/core/actions/review-session";
import { REVIEW_TEXT } from "@learning-routes/core/copy/review";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import newsreader from "@learning-routes/design-tokens/fonts/Newsreader-latin.woff2?url";
import { useEffect, useState } from "react";
import { data, redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import "../app-pages/app-pages.css";
import { pageContext } from "../context";
import { OwnHosts, ownHostsOf } from "../own-hosts";
import { Player } from "../player/player.client";
import { PlayerShell } from "../player/player-shell";
import { playerWords } from "../player/player-words.server";
import { lessonPage } from "../surface";
import { ButtonLink } from "../ui/button";
import { EmptyState } from "../ui/parts";
import type { Route } from "./+types/repaso";

// The day's review in the player (roadmap 4): the questions of one route that the review schedule
// brings back today, graded on the server and rescheduled, the route's progress untouched.

export const handle = lessonPage;

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: newsreader, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const answer = await runApiAction<ReviewSession>(context, request, "review.today", {
    enrollmentId: params.enrollmentId,
  });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  if (!answer.body?.output) {
    throw data(null, {
      status: answer.status === 429 || answer.status >= 500 ? answer.status : 404,
    });
  }
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  const { contentOrigin } = context.get(pageContext);
  return {
    ownHosts: ownHostsOf(context.get(pageContext)),
    view: answer.body.output.view,
    enrollmentId: params.enrollmentId,
    locale,
    words: playerWords(locale),
    review: REVIEW_TEXT[locale],
    runner: contentOrigin ? `${contentOrigin}/run/js` : null,
  };
}

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-store",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(self), payment=(), usb=()",
});

export function meta({ loaderData }: Route.MetaArgs) {
  const title = loaderData ? loaderData.review.title : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

export default function Repaso({ loaderData }: Route.ComponentProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { view, enrollmentId, locale, words, runner, ownHosts, review } = loaderData;
  if (view.beats.length === 0) {
    return (
      <main className="desk opening app-page">
        <h1 className="app-title">{review.title}</h1>
        <EmptyState
          title={review.emptyTitle}
          action={<ButtonLink href="/inicio">{review.back}</ButtonLink>}
        >
          {review.empty}
        </EmptyState>
      </main>
    );
  }
  if (!mounted) {
    return <PlayerShell view={view} locale={locale} opening={words.lesson.practice.opening} />;
  }
  return (
    <OwnHosts value={ownHosts}>
      <Player
        view={view}
        source={{ kind: "review", enrollmentId }}
        locale={locale}
        words={words}
        runner={runner}
        reviewWords={review}
      />
    </OwnHosts>
  );
}
