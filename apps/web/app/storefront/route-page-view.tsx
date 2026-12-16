import { LANGUAGE_NAMES } from "@learning-routes/core/copy/catalog";
import { CREATOR_TEXT } from "@learning-routes/core/copy/creator";
import type { LocaleCode } from "@learning-routes/core/locales";
import { paths } from "@learning-routes/core/paths";
import type { PublicRoute, PublicSpace } from "@learning-routes/public-read/reads";
import { ButtonLink } from "../ui/button";
import { Rising } from "../ui/rising";
import { RouteCover } from "../ui/route-cover";
import { RouteFigure } from "../ui/route-figure";
import { Avatar, CreatorFooter, CreatorHeader, type Links, lessonsOf } from "./creator-frame";
import { EnhancementScript } from "./enhancement-script";
import { moduleAndTopicWords } from "./route-facts-words";
import { filled, inLocale } from "./words";

// A route's page: you walk the route before you start it (docs/design/VISION.md).

const MINI_BOX = { width: 340, height: 90 };

/**
 * A module's mark: free, or opening with Plus past a paid route's free part. A free route marks
 * nothing: all of it is free, and the start card says so.
 */
function SaleMark({
  route,
  index,
  words,
}: {
  route: PublicRoute;
  index: number;
  words: (typeof CREATOR_TEXT)[LocaleCode];
}) {
  if (route.pricing !== "paid") {
    return null;
  }
  return index < route.freeModules ? (
    <span className="journey-free">{words.free}</span>
  ) : (
    <span className="journey-plus">{words.withPlus}</span>
  );
}

/** What starting gives: all of a free route, or a paid route's free modules. */
function offerOf(route: PublicRoute, words: (typeof CREATOR_TEXT)[LocaleCode]): string {
  if (route.pricing !== "paid" || route.freeModules >= route.moduleCount) {
    return words.startFree;
  }
  return route.freeModules <= 1
    ? words.startPaidOne
    : filled(words.startPaid, { n: route.freeModules });
}

/** Every station of the route, with its own mark, so it reads whole with no script. */
function Journey({ route, locale }: { route: PublicRoute; locale: LocaleCode }) {
  const words = CREATOR_TEXT[locale];
  return (
    <section className="journey" aria-labelledby="journey-title">
      <h2 id="journey-title" className="creator-section-title">
        {words.journey}
      </h2>
      <div className="journey-way">
        <ol className="journey-stops">
          {route.modules.flatMap((module, index) => [
            <li key={module.id} className="journey-stop journey-stop-module" data-kind="module">
              <span className="journey-module-number">
                {filled(words.moduleNumber, { n: index + 1 })}
              </span>
              <h3 className="journey-name">
                {inLocale(module.title, locale, route.sourceLocale)}
                <SaleMark route={route} index={index} words={words} />
              </h3>
            </li>,
            ...module.lessons.map((lesson, lessonIndex) => (
              <li key={`${module.id}-${lessonIndex}`} className="journey-stop" data-kind="topic">
                {`${lessonIndex + 1}. ${inLocale(lesson, locale, route.sourceLocale)}`}
              </li>
            )),
          ])}
        </ol>
      </div>
    </section>
  );
}

function StartCard({
  route,
  locale,
  appOrigin,
}: {
  route: PublicRoute;
  locale: LocaleCode;
  appOrigin: string;
}) {
  const words = CREATOR_TEXT[locale];
  const offer = offerOf(route, words);
  return (
    <aside className="start-card settle-4">
      <RouteFigure lessons={lessonsOf(route)} seed={route.routeId} box={MINI_BOX} />
      <p className="start-title">{words.startTitle}</p>
      <p className="start-offer">{offer}</p>
      {/* Only the route's id: the app resolves everything else on the server. */}
      <ButtonLink className="start-action" href={`${appOrigin}/empezar?ruta=${route.routeId}`}>
        {words.start}
      </ButtonLink>
      <p className="start-note">{words.startNote}</p>
    </aside>
  );
}

export function RoutePage({
  space,
  route,
  locale,
  appOrigin,
  platformOrigin,
}: { space: PublicSpace; route: PublicRoute; locale: LocaleCode } & Links) {
  const words = CREATOR_TEXT[locale];
  const language = LANGUAGE_NAMES[locale][route.sourceLocale as LocaleCode] ?? route.sourceLocale;
  const creator = inLocale(space.name, locale);
  return (
    <>
      <CreatorHeader space={space} locale={locale} appOrigin={appOrigin} />
      <main className="route-page stage moment opening">
        <RouteCover
          seed={route.routeId}
          title={inLocale(route.title, locale, route.sourceLocale)}
          wide
          className="route-hero settle-1"
        />
        <section className="route-intro">
          <a className="route-by settle-1" href={paths.creator(locale, space.slug)}>
            <Avatar name={creator} />
            {filled(words.routeBy, { creator })}
          </a>
          <h1 className="route-title">
            <Rising text={inLocale(route.title, locale, route.sourceLocale)} />
          </h1>
          <p className="route-description settle-2">
            {inLocale(route.description, locale, route.sourceLocale)}
          </p>
          <p className="route-facts settle-3">
            {`${moduleAndTopicWords(locale, route)}. ${words.levels[route.level]} ${filled(words.inLanguage, { language })}`}
          </p>
        </section>
        <div className="route-body">
          <div className="route-main">
            <Journey route={route} locale={locale} />
          </div>
          <StartCard route={route} locale={locale} appOrigin={appOrigin} />
        </div>
      </main>
      <CreatorFooter space={space} locale={locale} platformOrigin={platformOrigin} />
      <EnhancementScript page="stage" />
    </>
  );
}
