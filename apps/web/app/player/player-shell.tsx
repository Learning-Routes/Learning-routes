import type { PlayView } from "@learning-routes/core/actions/player";
import type { LocaleCode } from "@learning-routes/core/locales";
import { inLocale } from "../storefront/words";
import { firstOpen } from "./first-open";

/**
 * What the server sends before the player wakes (Platform STEP 15): its bar and the topic's
 * title, in the player's own classes, so the page is the lesson at once and not a wait. No
 * inline style: the CSP allows none in HTML, and the player sets its colours once it runs.
 */
export function PlayerShell({
  view,
  locale,
  opening,
}: {
  view: PlayView;
  locale: LocaleCode;
  opening: string;
}) {
  const say = (text: PlayView["title"]) => inLocale(text, locale, view.sourceLocale);
  // The same bar the player draws on its first frame, so nothing moves when it takes over. It
  // is drawn only: the player's own bar, with its label, replaces it a moment later.
  const at = firstOpen(view);
  return (
    <div className="player" aria-busy="true">
      <div className="p-topbar">
        <p className="p-topbar-route">{say(view.routeTitle)}</p>
        <div className="p-segs" aria-hidden="true">
          {view.beats.map((beat, i) => (
            <i key={beat.id} className={i < at ? "is-done" : i === at ? "is-now" : ""} />
          ))}
        </div>
        <span className="p-xp">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          {view.xp.topic} XP
        </span>
      </div>
      <div className="p-body">
        <main className="p-main">
          <div className="p-content">
            <h1 className="p-title">{say(view.title)}</h1>
            <p className="p-sub">{opening}</p>
          </div>
        </main>
      </div>
    </div>
  );
}
