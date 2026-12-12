import type { Explainer } from "@learning-routes/core/content/explainer";
import { fill } from "@learning-routes/core/copy/fill";
import { lazy, Suspense, useEffect, useState } from "react";
import { type ExplainerProps, optionText, spoken } from "./explainer-text";
import "./explainer-shell.css";

// An explainer in a lesson (Platform STEP 24 §4). The server sends the poster and the transcript
// with every question, so the lesson teaches without JavaScript; once the page runs, the player's
// own chunk comes in and the poster becomes the stage. Pages without an explainer load none of it.

const Player = lazy(() => import("./explainer-player"));

/** Whether a motion block's data has the shape of an explainer core has already checked. */
export function asExplainer(data: unknown): Explainer | null {
  const chapters = (data as { chapters?: unknown } | null)?.chapters;
  return Array.isArray(chapters) && chapters.length > 0 ? (data as Explainer) : null;
}

function minutesOf(explainer: Explainer, text: ExplainerProps["text"]): number {
  const characters = explainer.chapters
    .flatMap((chapter) => chapter.beats.map((beat) => spoken(text(beat.say)).length))
    .reduce((sum, count) => sum + count, 0);
  // The player's estimated pace, 14 characters a second, with its breaths.
  return Math.max(1, Math.round(characters / 12 / 60));
}

function Poster({ explainer, words, text }: Pick<ExplainerProps, "explainer" | "words" | "text">) {
  return (
    <div className="xp-poster">
      <p className="xp-poster-kind">{words.video}</p>
      <p className="xp-poster-title">{text(explainer.chapters[0]?.title)}</p>
      <p className="xp-poster-meta">
        {fill(words.summary, {
          n: explainer.chapters.length,
          min: minutesOf(explainer, text),
        })}
      </p>
    </div>
  );
}

/** Every word the voice says and every question, by chapter: the video for whoever cannot play it. */
function Transcript({
  explainer,
  words,
  text,
}: Pick<ExplainerProps, "explainer" | "words" | "text">) {
  return (
    <details className="xp-transcript lesson-aside">
      <summary>{words.transcript}</summary>
      {explainer.chapters.map((chapter, index) => (
        <section key={text(chapter.title)}>
          <h4 className="lesson-aside-label">
            {fill(words.chapter, { n: index + 1 })}. {text(chapter.title)}
          </h4>
          {chapter.beats.map((beat, beatIndex) => (
            <p key={beatIndex}>{spoken(text(beat.say))}</p>
          ))}
          <p>
            <b>{words.beforeYouGoOn}:</b> {text(chapter.check.prompt)}
          </p>
          <ul>
            {chapter.check.options.map((option, optionIndex) => (
              <li key={optionIndex}>{optionText(option, text)}</li>
            ))}
          </ul>
          <details>
            <summary>{words.showAnswer}</summary>
            <p>
              <b>{optionText(chapter.check.options[chapter.check.answer], text)}.</b>{" "}
              {text(chapter.check.why)}
            </p>
          </details>
        </section>
      ))}
    </details>
  );
}

export function ExplainerBlock(props: ExplainerProps) {
  const [running, setRunning] = useState(false);
  useEffect(() => setRunning(true), []);
  return (
    <section className="xp lesson-video" aria-label={props.words.video}>
      {running ? (
        <Suspense fallback={<Poster {...props} />}>
          <Player {...props} />
        </Suspense>
      ) : (
        <Poster {...props} />
      )}
      <Transcript {...props} />
    </section>
  );
}
