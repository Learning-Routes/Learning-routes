import type { PlayView } from "@learning-routes/core/actions/player";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import { useEffect, useState } from "react";
import { data, redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import { pageContext } from "../context";
import { OwnHosts, ownHostsOf } from "../own-hosts";
import { Player } from "../player/player.client";
import { PlayerShell } from "../player/player-shell";
import { playerWords } from "../player/player-words.server";
import { inLocale } from "../storefront/words";
import { lessonPage } from "../surface";
import type { Route } from "./+types/practica";

// A draft's topic in the student's player, for those who make the route: the same beats and the
// same grading, with nothing kept. Only a member of the space can open it, like the preview.

export const handle = lessonPage;

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const topic = Number(params.n);
  if (!Number.isInteger(topic) || topic < 1) {
    throw data(null, { status: 404 });
  }
  const answer = await runApiAction<PlayView>(context, request, "route.practice", {
    routeId: params.routeId,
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
  const { contentOrigin } = context.get(pageContext);
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  return {
    ownHosts: ownHostsOf(context.get(pageContext)),
    view: answer.body.output,
    routeId: params.routeId,
    locale,
    words: playerWords(locale),
    runner: contentOrigin ? `${contentOrigin}/run/js` : null,
  };
}

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-store",
  // Speaking beats listen through the browser's own speech recognition, as on a student's topic.
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(self), payment=(), usb=()",
});

export function meta({ loaderData }: Route.MetaArgs) {
  const title = loaderData
    ? inLocale(loaderData.view.title, loaderData.locale, loaderData.view.sourceLocale)
    : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

export default function Practica({ loaderData }: Route.ComponentProps) {
  const { view, routeId, locale, words, runner, ownHosts } = loaderData;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <PlayerShell view={view} locale={locale} opening={words.lesson.practice.opening} />;
  }
  return (
    <OwnHosts value={ownHosts}>
      <Player
        view={view}
        source={{ kind: "draft", routeId }}
        locale={locale}
        words={words}
        runner={runner}
      />
    </OwnHosts>
  );
}
