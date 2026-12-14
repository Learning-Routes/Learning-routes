import type { LessonView } from "@learning-routes/core/content/lesson-view";
import { BRAND, negotiateLocale } from "@learning-routes/core/locales";
import type { LocalizedText } from "@learning-routes/core/localized-text";
import { data, redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import { AppHeader } from "../app-pages/app-header";
import "../app-pages/app-pages.css";
import { LessonWordsContext } from "../app-pages/lesson-context";
import { LessonBlocks } from "../app-pages/lesson-parts";
import { lessonWords } from "../app-pages/lesson-words.server";
import "../app-pages/lesson.css";
import { pageContext } from "../context";
import { OwnHosts, ownHostsOf } from "../own-hosts";
import { usePageWords } from "../page-words";
import { pageWords } from "../page-words.server";
import { inLocale } from "../storefront/words";
import { lessonPage } from "../surface";
import { Rising } from "../ui/rising";
import type { Route } from "./+types/vista-previa";

// A draft, as a student would read it, for those who make it (Platform STEP 8 §3). Nothing a student
// sees changes until it is published; only a member of the space can open this.

interface Preview {
  view: LessonView | null;
  route: { title: LocalizedText; sourceLocale: string };
  outline: { title: LocalizedText; lessons: LocalizedText[] }[];
}

export const handle = lessonPage;

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const wanted = Number(new URL(request.url).searchParams.get("tema"));
  const answer = await runApiAction<Preview>(context, request, "route.preview", {
    routeId: params.routeId,
    ...(Number.isInteger(wanted) && wanted > 0 ? { topic: wanted } : {}),
  });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  if (!answer.body?.output) {
    throw data(null, { status: 404 });
  }
  const locale = negotiateLocale(request.headers.get("accept-language"), "es");
  return {
    ownHosts: ownHostsOf(context.get(pageContext)),
    ...answer.body.output,
    current: wanted > 0 ? wanted : 1,
    routeId: params.routeId,
    locale,
    words: lessonWords(locale),
    pageWords: pageWords(locale, "creatorHub"),
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  // No words when the loader failed: the page is titled with the name alone.
  const part = loaderData?.pageWords?.creatorHub.previewBand;
  return [{ title: part ? `${part} · ${BRAND}` : BRAND }, { name: "robots", content: "noindex" }];
}

export default function VistaPrevia({ loaderData }: Route.ComponentProps) {
  const { view, route, outline, current, routeId, locale } = loaderData;
  const words = usePageWords("creatorHub");
  const source = route.sourceLocale;
  let number = 0;
  return (
    <OwnHosts value={loaderData.ownHosts}>
      <LessonWordsContext.Provider value={loaderData.words}>
        <div className="desk opening">
          <AppHeader locale={locale} place="teach" />
          <p className="preview-band" role="status">
            {words.previewBand}
          </p>
          <div className="preview-page">
            <nav className="preview-outline" aria-label={words.previewOutline}>
              <h1 className="app-title">
                <Rising text={inLocale(route.title, locale, source)} />
              </h1>
              {outline.map((module, index) => (
                <section key={index}>
                  <h2 className="my-route-title">{inLocale(module.title, locale, source)}</h2>
                  <ol>
                    {module.lessons.map((lesson) => {
                      number += 1;
                      return (
                        <li key={number}>
                          <a
                            className="text-link"
                            aria-current={number === current ? "page" : undefined}
                            href={`/creador/rutas/${routeId}/vista-previa?tema=${number}`}
                          >
                            {inLocale(lesson, locale, source)}
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))}
            </nav>
            {view ? (
              <article className="lesson">
                <h2 className="lesson-title">{inLocale(view.title, locale, source)}</h2>
                <p className="preview-practice">
                  <a
                    className="button button-primary button-small"
                    href={`/creador/rutas/${routeId}/practica/${current}`}
                  >
                    <span className="button-label">{words.previewPractice}</span>
                  </a>
                </p>
                <LessonBlocks
                  blocks={view.blocks}
                  locale={locale}
                  source={source}
                  creator={inLocale(view.creator, locale, source)}
                  onAllRight={() => undefined}
                />
              </article>
            ) : (
              <p className="app-copy">{words.previewEmpty}</p>
            )}
          </div>
        </div>
      </LessonWordsContext.Provider>
    </OwnHosts>
  );
}
