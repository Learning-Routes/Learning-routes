import { fill } from "@learning-routes/core/copy/fill";
import type { ReviewText } from "@learning-routes/core/copy/review";
import { Icon, usePlayer } from "./shared";

// The end of the day's review: how many came right the first time, and back to Inicio. No XP: a
// review practises what was already earned.

export function ReviewSummary({
  words,
  firstTry,
  graded,
}: {
  words: ReviewText;
  firstTry: number;
  graded: number;
}) {
  const player = usePlayer().words;
  return (
    <section className="p-summary p-in">
      <span className="p-summary-ring p-ring" aria-hidden="true">
        <Icon name="check" size={34} />
      </span>
      <h1 className="p-title">{words.done}</h1>
      <p className="p-sub">{words.doneBody}</p>
      <dl className="p-stats">
        <div>
          <dt>{player.firstTry}</dt>
          <dd>{fill(player.scoreOf, { n: firstTry, total: graded })}</dd>
        </div>
      </dl>
      <div className="p-row">
        <a className="p-primary" href="/inicio">
          {words.back}
        </a>
      </div>
    </section>
  );
}
