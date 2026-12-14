import type { ExplainerChapter } from "@learning-routes/core/content/explainer";
import type { ExplainerText } from "@learning-routes/core/copy/explainer";
import type { Ref } from "react";
import type { Progress } from "./explainer-progress";
import { clockText, optionText } from "./explainer-text";

// The player's controls: the bar under the stage, the chapter list, and the question that closes
// each chapter. Every control is a real button or input, labelled, and 44 px or more to touch.

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

function Glyph({ name }: { name: "play" | "pause" | "back" | "forward" }) {
  const paths = {
    play: "M8 5.5v13l11-6.5z",
    pause: "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z",
    back: "M11 6.5L5.5 12l5.5 5.5M18.5 6.5L13 12l5.5 5.5",
    forward: "M13 6.5l5.5 5.5-5.5 5.5M5.5 6.5L11 12l-5.5 5.5",
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`xp-glyph xp-glyph-${name}`}>
      <path d={paths[name]} />
    </svg>
  );
}

export function Bar({
  words,
  playing,
  duration,
  rate,
  captions,
  range,
  time,
  onToggle,
  onSkip,
  onSeek,
  onRate,
  onCaptions,
}: {
  words: ExplainerText;
  playing: boolean;
  duration: number;
  rate: number;
  captions: boolean;
  range: Ref<HTMLInputElement>;
  time: Ref<HTMLSpanElement>;
  onToggle: () => void;
  onSkip: (seconds: number) => void;
  onSeek: (seconds: number) => void;
  onRate: (rate: number) => void;
  onCaptions: () => void;
}) {
  return (
    <div className="xp-bar">
      <button
        type="button"
        className="xp-btn xp-btn-main"
        onClick={onToggle}
        aria-label={playing ? words.pause : words.play}
      >
        <Glyph name={playing ? "pause" : "play"} />
      </button>
      <button type="button" className="xp-btn" onClick={() => onSkip(-10)} aria-label={words.back}>
        <Glyph name="back" />
      </button>
      <button
        type="button"
        className="xp-btn"
        onClick={() => onSkip(10)}
        aria-label={words.forward}
      >
        <Glyph name="forward" />
      </button>
      <input
        ref={range}
        className="xp-range"
        type="range"
        min={0}
        max={Math.max(1, Math.round(duration * 10))}
        defaultValue={0}
        aria-label={words.position}
        onChange={(event) => onSeek(Number(event.currentTarget.value) / 10)}
      />
      <span className="xp-time" ref={time}>
        0:00 / {clockText(duration)}
      </span>
      <label className="xp-speed">
        <span className="xp-hidden">{words.speed}</span>
        <select value={rate} onChange={(event) => onRate(Number(event.currentTarget.value))}>
          {SPEEDS.map((speed) => (
            <option key={speed} value={speed}>
              {speed}×
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className={`xp-btn xp-cc ${captions ? "is-pressed" : ""}`}
        aria-pressed={captions}
        onClick={onCaptions}
      >
        CC<span className="xp-hidden"> {words.captions}</span>
      </button>
    </div>
  );
}

export function Chapters({
  chapters,
  at,
  progress,
  minutes,
  words,
  text,
  onPick,
}: {
  chapters: ExplainerChapter[];
  at: number;
  progress: Pick<Progress, "isOpen" | "isPassed">;
  minutes: number[];
  words: ExplainerText;
  text: (value: unknown) => string;
  onPick: (index: number) => void;
}) {
  return (
    <nav className="xp-chapters" aria-label={words.chapters}>
      <ol>
        {chapters.map((chapter, index) => (
          <li key={text(chapter.title)}>
            <button
              type="button"
              aria-current={index === at ? "step" : undefined}
              className={progress.isPassed(index) ? "is-done" : ""}
              disabled={!progress.isOpen(index)}
              onClick={() => onPick(index)}
            >
              <span className="xp-chapter-n">{index + 1}</span>
              <span className="xp-chapter-title">
                {text(chapter.title)}
                {progress.isOpen(index) ? null : <span className="xp-hidden"> {words.locked}</span>}
              </span>
              <span className="xp-chapter-time">{clockText(minutes[index] ?? 0)}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type Answer = { picked: number; right: boolean } | null;

export function Check({
  chapter,
  answer,
  last,
  words,
  text,
  heading,
  onPick,
  onRetry,
  onReplay,
  onNext,
}: {
  chapter: ExplainerChapter;
  answer: Answer;
  last: boolean;
  words: ExplainerText;
  text: (value: unknown) => string;
  heading: Ref<HTMLHeadingElement>;
  onPick: (index: number) => void;
  onRetry: () => void;
  onReplay: () => void;
  onNext: () => void;
}) {
  const { check } = chapter;
  return (
    <section className="xp-check" aria-labelledby="xp-check-q">
      <p className="xp-check-kind">{words.beforeYouGoOn}</p>
      <h3 id="xp-check-q" ref={heading} tabIndex={-1}>
        {text(check.prompt)}
      </h3>
      <div className="xp-options">
        {check.options.map((option, index) => {
          const state = answer?.picked === index ? (answer.right ? "is-right" : "is-wrong") : "";
          return (
            <button
              key={index}
              type="button"
              className={`xp-option ${state}`}
              disabled={answer?.right === true || (answer !== null && !answer.right)}
              onClick={() => onPick(index)}
            >
              {optionText(option, text)}
            </button>
          );
        })}
      </div>
      {answer ? (
        <div className={`xp-verdict ${answer.right ? "is-right" : "is-wrong"}`} aria-live="polite">
          <p>
            <b>{answer.right ? words.right : words.notYet}</b> {text(check.why)}
          </p>
          {answer.right && last ? <p className="xp-finished">{words.finished}</p> : null}
          <div className="xp-verdict-actions">
            {answer.right ? (
              <button type="button" className="xp-pill xp-pill-main" onClick={onNext}>
                {last ? words.watchAgain : words.next}
              </button>
            ) : (
              <>
                <button type="button" className="xp-pill xp-pill-main" onClick={onRetry}>
                  {words.tryAgain}
                </button>
                <button type="button" className="xp-pill" onClick={onReplay}>
                  {words.replay}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
