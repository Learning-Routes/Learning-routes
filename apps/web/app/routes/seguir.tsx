import type { LessonView } from "@learning-routes/core/content/lesson-view";
import { UNLOCK_TEXT } from "@learning-routes/core/copy/unlock";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import { useState } from "react";
import { data, redirect } from "react-router";
import { askApi, runApiAction } from "../app-api.server";
import "../app-pages/lesson.css";
import { AppHeader } from "../app-pages/app-header";
import { useFrameWords } from "../app-pages/frame-words";
import { LessonBar } from "../app-pages/lesson-bar";
import { LessonWordsContext } from "../app-pages/lesson-context";
import { isAnswerable, LessonBlocks, TopicDone } from "../app-pages/lesson-parts";
import { lessonWords } from "../app-pages/lesson-words.server";
import { type Offer, Unlock } from "../app-pages/unlock";
import { pageContext } from "../context";
import { OwnHosts, ownHostsOf } from "../own-hosts";
import { filled, inLocale } from "../storefront/words";
import { lessonPage } from "../surface";
import { ButtonLink } from "../ui/button";
import { usePreloadRoute } from "../ui/preload-route";
import { Rising } from "../ui/rising";
import type { Route } from "./+types/seguir";

// A topic (docs/design/reference/vision/pages.html, "Un tema"): the desk, and the one celebration
// is the gold dot moving on. Reading only: saving progress waits for Platform STEP 8.

export const handle = lessonPage;

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const wanted = Number(new URL(request.url).searchParams.get("tema"));
  const answer = await runApiAction<LessonView>(context, request, "lesson.read", {
    enrollmentId: params.enrollmentId,
    ...(Number.isInteger(wanted) && wanted > 0 ? { topic: wanted } : {}),
  });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  if (!answer.body?.output) {
    // Not found is an answer; a limit or an outage is not, and must not look like one.
    throw data(null, {
      status: answer.status === 429 || answer.status >= 500 ? answer.status : 404,
    });
  }
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  const lesson = answer.body.output;
  // A locked topic offers to open it; the prices are Polar's, read through the API.
  const offers = lesson.locked
    ? ((await askApi<{ offers?: Offer[] }>(context, request, "/api/billing/offers")).body?.offers ??
      [])
    : [];
  return {
    offers,
    unlock: lesson.locked ? UNLOCK_TEXT[locale] : null,
    justPaid: new URL(request.url).searchParams.has("pagado"),
    ownHosts: ownHostsOf(context.get(pageContext)),
    lesson,
    enrollmentId: params.enrollmentId,
    locale,
    words: lessonWords(locale),
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  const title = loaderData
    ? inLocale(loaderData.lesson.title, loaderData.locale, loaderData.lesson.sourceLocale)
    : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

export default function Seguir({ loaderData }: Route.ComponentProps) {
  const frame = useFrameWords();
  usePreloadRoute("routes/tema");
  const { lesson, locale, enrollmentId } = loaderData;
  const words = loaderData.words.lesson;
  const [done, setDone] = useState(false);
  const source = lesson.sourceLocale;
  const nextHref = lesson.next
    ? `/mis-rutas/${enrollmentId}?tema=${lesson.next.number}`
    : "/mis-rutas";
  return (
    <OwnHosts value={loaderData.ownHosts}>
      <LessonWordsContext.Provider value={loaderData.words}>
        <div className="desk opening">
          <AppHeader locale={locale} place="learn" />
          <LessonBar lesson={lesson} done={done} />
          <article className="lesson">
            <p className="lesson-route settle-1">{inLocale(lesson.routeTitle, locale, source)}</p>
            <h1 className="lesson-title">
              <Rising text={inLocale(lesson.title, locale, source)} />
            </h1>
            {lesson.locked && loaderData.unlock ? (
              loaderData.justPaid ? (
                <p className="lesson-note settle-2" role="status">
                  {loaderData.unlock.arriving}
                </p>
              ) : (
                <Unlock
                  words={loaderData.unlock}
                  locale={locale}
                  offers={loaderData.offers}
                  back={`/mis-rutas/${enrollmentId}?tema=${lesson.topicNumber}`}
                />
              )
            ) : (
              <>
                {lesson.blocks.length > 0 ? (
                  <p className="lesson-play settle-2">
                    <ButtonLink href={`/mis-rutas/${enrollmentId}/tema/${lesson.topicNumber}`}>
                      {loaderData.words.practice.practiceTopic}
                    </ButtonLink>
                  </p>
                ) : null}
                <LessonBlocks
                  blocks={lesson.blocks}
                  locale={locale}
                  source={source}
                  creator={inLocale(lesson.creator, locale, source)}
                  onAllRight={() => setDone(true)}
                />
                {lesson.blocks.length === 0 ? <p className="settle-2">{words.empty}</p> : null}
                <TopicDone
                  shown={done || !lesson.blocks.some(isAnswerable)}
                  celebrate={done}
                  href={nextHref}
                  nextLine={
                    lesson.next
                      ? filled(words.nextIs, {
                          n: lesson.next.number,
                          title: inLocale(lesson.next.title, locale, source),
                        })
                      : words.routeDone
                  }
                  action={lesson.next ? words.nextTopic : frame.appPages.backToMyRoutes}
                />
              </>
            )}
          </article>
        </div>
      </LessonWordsContext.Provider>
    </OwnHosts>
  );
}
