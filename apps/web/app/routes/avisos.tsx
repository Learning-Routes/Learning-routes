import { BRAND } from "@learning-routes/core/locales";
import { Form, redirect } from "react-router";
import { isFromTheApp, runApiAction } from "../app-api.server";
import { AppHeader } from "../app-pages/app-header";
import { frameWordsOf, useFrameWords } from "../app-pages/frame-words";
import { NoticeList } from "../community/notice-list";
import { usePageWords } from "../page-words";
import { localeAndWords } from "../page-words.server";
import { ownList, ownNotices } from "../shell.server";
import type { Route } from "./+types/avisos";

// Avisos (Platform STEP 23): what happened to what one wrote, newest first.

export async function loader({ request, context }: Route.LoaderArgs) {
  const [list, notices] = await Promise.all([
    ownList(context, request),
    ownNotices(context, request),
  ]);
  if (!list) {
    throw redirect("/sign-in");
  }
  return {
    enrollments: list.enrollments,
    teaches: list.teaches,
    notices,
    now: Date.now(),
    ...localeAndWords(request, "hub", "community"),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!isFromTheApp(request, context)) {
    throw new Response(null, { status: 403 });
  }
  await runApiAction(context, request, "notification.read", {});
  return null;
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData, matches }: Route.MetaArgs) {
  const frame = frameWordsOf(matches);
  const title = loaderData && frame ? frame.shell.notices : "";
  return [{ title: `${title} · ${BRAND}` }, { name: "robots", content: "noindex" }];
}

export default function Avisos({ loaderData }: Route.ComponentProps) {
  const hubWords = usePageWords("hub");
  const frame = useFrameWords();
  const { enrollments, teaches, notices, now, locale } = loaderData;
  const words = { ...frame.shell, ...hubWords };
  return (
    <div className="desk">
      <AppHeader locale={locale} place="notices" teaches={teaches} />
      <main className="app-page hub hub-narrow">
        <div className="hub-card-title">
          <h1 className="app-title">{words.notices}</h1>
          {notices.unread > 0 ? (
            <Form method="post">
              <button type="submit" className="button button-secondary button-small">
                <span className="button-label">{words.markRead}</span>
              </button>
            </Form>
          ) : null}
        </div>
        <section className="hub-card">
          <NoticeList notices={notices.items} enrollments={enrollments} locale={locale} now={now} />
        </section>
      </main>
    </div>
  );
}
