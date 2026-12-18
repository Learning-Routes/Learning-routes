import type { ReviewSession } from "@learning-routes/core/actions/review-session";
import { REVIEW_TEXT, type ReviewText } from "@learning-routes/core/copy/review";
import { BRAND, type LocaleCode } from "@learning-routes/core/locales";
import { paths } from "@learning-routes/core/paths";
import type { CommunityItem } from "@learning-routes/core/repos/community-ports";
import type { OwnEnrollment } from "@learning-routes/core/repos/ports";
import { redirect } from "react-router";
import { isFromTheApp, runApiAction } from "../app-api.server";
import { AppHeader } from "../app-pages/app-header";
import "../app-pages/app-pages.css";
import "../app-pages/my-routes.css";
import { frameWordsOf, useFrameWords } from "../app-pages/frame-words";
import { CarryOn, MyRoute, useArrivingEnrollment } from "../app-pages/my-routes-parts";
import { RouteUpdates } from "../app-pages/route-updates";
import { NoticeList } from "../community/notice-list";
import { ago, Face } from "../community/post";
import { pageContext } from "../context";
import { usePageWords } from "../page-words";
import { localeAndWords } from "../page-words.server";
import { ownList, ownNotices } from "../shell.server";
import { filled } from "../storefront/words";
import { ButtonLink } from "../ui/button";
import { EmptyState } from "../ui/parts";
import { usePreloadRoute } from "../ui/preload-route";
import { Rising } from "../ui/rising";
import type { Route } from "./+types/inicio";

// Inicio (Platform STEP 23): the one place everything meets, and since December what was "Mis
// rutas" too. The topic to carry on with, every route one follows, what people ask in that route
// and one's notices.

const nextOf = (enrollments: OwnEnrollment[]) =>
  enrollments.find(({ place }) => !place.finished && place.title !== null);

export async function loader({ request, context }: Route.LoaderArgs) {
  const [list, notices] = await Promise.all([
    ownList(context, request),
    ownNotices(context, request),
  ]);
  if (!list) {
    throw redirect("/sign-in");
  }
  const next = nextOf(list.enrollments);
  // The questions of the route one is on, and what its review brings back today. If either does
  // not answer, the page still does.
  const [thread, review] = next
    ? await Promise.all([
        runApiAction<{ pinned: CommunityItem[]; items: CommunityItem[] }>(
          context,
          request,
          "community.list",
          { routeId: next.routeId, limit: 20 },
        ).catch(() => null),
        runApiAction<ReviewSession>(context, request, "review.today", {
          enrollmentId: next.enrollmentId,
        }).catch(() => null),
      ])
    : [null, null];
  const posts = thread?.body?.output;
  const words = localeAndWords(request, "hub", "community", "routeMap", "catalog", "routeUpdates");
  return {
    ...list,
    notices: notices.items.slice(0, 3),
    questions: [...(posts?.pinned ?? []), ...(posts?.items ?? [])]
      .filter((post) => post.kind === "question" && !post.isDeleted && !post.isHidden)
      .slice(0, 3),
    due: review?.body?.output?.view.beats.length ?? 0,
    reviewText: REVIEW_TEXT[words.locale],
    now: Date.now(),
    newEnrollment: new URL(request.url).searchParams.get("nueva"),
    ...words,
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
  const title = loaderData && frame ? frame.shell.home : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

function Questions({
  questions,
  enrollment,
  locale,
  now,
}: {
  questions: CommunityItem[];
  enrollment: OwnEnrollment;
  locale: LocaleCode;
  now: number;
}) {
  const communityWords = usePageWords("community");
  const hubWords = usePageWords("hub");
  const frame = useFrameWords();
  const words = { ...communityWords, ...frame.shell, ...hubWords };
  const community = `/comunidad/${enrollment.enrollmentId}`;
  return (
    <section className="hub-card" aria-labelledby="hub-questions">
      <h2 id="hub-questions" className="hub-card-title">
        {words.questionsTitle}
        <a className="text-link" href={community}>
          {words.seeAll}
        </a>
      </h2>
      {questions.length === 0 ? <p className="hub-quiet">{words.noQuestions}</p> : null}
      <ul className="hub-questions">
        {questions.map((question) => (
          <li key={question.id}>
            <Face name={question.authorName} />
            <a href={`${community}#p-${question.id}`}>
              <b>{question.body}</b>
              <span>
                {`${question.authorName || words.someone}, ${ago(question.createdAt, now, locale, words.now)}`}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <ButtonLink href={`${community}#preguntar`} emphasis="secondary" size="small">
        {words.ask}
      </ButtonLink>
    </section>
  );
}

export default function Inicio({ loaderData, actionData }: Route.ComponentProps) {
  const hubWords = usePageWords("hub");
  const frame = useFrameWords();
  usePreloadRoute("routes/tema");
  const { enrollments, name, teaches, notices, questions, due, reviewText, now, locale } =
    loaderData;
  const { platformOrigin } = loaderData;
  const arriving = useArrivingEnrollment(loaderData.newEnrollment);
  const words = {
    ...frame.appPages,
    ...frame.myRoutes,
    ...frame.shell,
    ...hubWords,
  };
  const catalog = `${platformOrigin}${paths.catalog(locale)}`;
  const next = nextOf(enrollments);
  return (
    <div className="desk opening">
      <AppHeader locale={locale} place="home" teaches={teaches} />
      <main className="app-page hub my-page moment">
        <div className="my-top">
          <h1 className="app-title">
            <Rising text={name ? filled(words.hello, { name }) : words.home} />
          </h1>
          {teaches ? (
            <nav aria-label={words.modeLabel} className="settle-1">
              <ul className="app-modes">
                <li>
                  <a className="app-mode" aria-current="page" href="/inicio">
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
            <div className="hub-row">
              {next && due > 0 ? (
                <ReviewCard enrollmentId={next.enrollmentId} due={due} text={reviewText} />
              ) : null}
              <section aria-labelledby="my-all" className="my-all settle-4">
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
                <a className="text-link" href={catalog}>
                  {words.exploreMore}
                </a>
              </section>
              <div className="hub-side">
                {next ? (
                  <Questions questions={questions} enrollment={next} locale={locale} now={now} />
                ) : null}
                <section className="hub-card" aria-labelledby="hub-notices">
                  <h2 id="hub-notices" className="hub-card-title">
                    {words.notices}
                    <a className="text-link" href="/avisos">
                      {words.seeAll}
                    </a>
                  </h2>
                  <NoticeList
                    notices={notices}
                    enrollments={enrollments}
                    locale={locale}
                    now={now}
                  />
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/** The day's review: questions already answered that come back today, so they are not forgotten. */
function ReviewCard({
  enrollmentId,
  due,
  text,
}: {
  enrollmentId: string;
  due: number;
  text: ReviewText;
}) {
  return (
    <section className="hub-card hub-review" aria-labelledby="hub-review">
      <h2 id="hub-review" className="hub-card-title">
        {text.title}
      </h2>
      <p className="hub-quiet">{due === 1 ? text.dueOne : filled(text.dueMany, { n: due })}</p>
      <ButtonLink href={`/repaso/${enrollmentId}`}>{text.start}</ButtonLink>
    </section>
  );
}
