import type { PlayView } from "@learning-routes/core/actions/player";
import type { ReviewText } from "@learning-routes/core/copy/review";
import type { LocaleCode } from "@learning-routes/core/locales";
import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { LessonWordsContext } from "../app-pages/lesson-context";
import { Beat } from "./beat";
import { Outline, Sheet, Summary, TopBar, Tutor } from "./parts";
import { type PlaySource, type Primary, placesOf, useFlow } from "./player-flow";
import type { PlayerWords } from "./player-words.server";
import { ReviewSummary } from "./review-summary";
import { Icon, makeCtx, PlayerContext, type Submission, usePlayer } from "./shared";
import type { TutorAsk } from "./tutor-panel";
import "./player.css";
import "./beats.css";
import "./player-v2.css";
import newsreader from "@learning-routes/design-tokens/fonts/Newsreader-latin.woff2?url";

const FAMILY = "Newsreader";
/** The tutor takes a question of at most this many characters; the answer goes with it. */
const ANSWER_CHARS = 600;

/** The learner's answer as the tutor reads it: its values, in order, and short. */
function answerText(submission: Submission | null): string | null {
  if (!submission) {
    return null;
  }
  const said = JSON.stringify(Object.values(submission));
  return said === "[]" ? null : said.slice(0, ANSWER_CHARS);
}
const QUOTES = /["']/g;

/** The reading face, loaded once, only where lessons are read; the CSS names it with a fallback. */
function useReadingFace() {
  useEffect(() => {
    // Not document.fonts.check: for a family the page never declared it answers true, as if the
    // system had it, and the face was never loaded.
    const declared = [...document.fonts].some((face) => face.family.replace(QUOTES, "") === FAMILY);
    if (typeof FontFace === "undefined" || declared) {
      return;
    }
    const face = new FontFace(FAMILY, `url(${newsreader}) format("woff2")`, {
      weight: "400 600",
      display: "swap",
    });
    face
      .load()
      .then((loaded) => document.fonts.add(loaded))
      .catch(() => undefined);
  }, []);
}

/** The tutor's panel: open or not, and a question the wrong answer's sheet hands it. */
function useTutor(source: PlaySource, whyQuestion: string, submission: Submission | null) {
  const [isOpen, setIsOpen] = useState(false);
  const [pending, setPending] = useState<TutorAsk | null>(null);
  const takePending = useCallback(() => setPending(null), []);
  const askWhy =
    source.kind === "enrollment"
      ? () => {
          setPending({ question: whyQuestion, lastAnswer: answerText(submission) });
          setIsOpen(true);
        }
      : null;
  return {
    isOpen,
    pending,
    takePending,
    askWhy,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };
}

// The lesson player (Platform STEP 12): one beat at a time, graded on the server, with the creator's
// colour as the one accent. Rendered in the browser only, so its inline styles go through the CSSOM.

interface PlayerProps {
  view: PlayView;
  source: PlaySource;
  locale: LocaleCode;
  words: PlayerWords;
  runner: string | null;
  /** The day's review: its own ending, and no topic's outline. */
  reviewWords?: ReviewText;
}

export function Player({ view, source, locale, words, runner, reviewWords }: PlayerProps) {
  useReadingFace();
  const ctx = useMemo(
    () => makeCtx(locale, view.sourceLocale, words, runner),
    [locale, view.sourceLocale, words, runner],
  );
  const flow = useFlow(view, source);
  const { play, next, done, primary, failed } = flow;
  const total = view.beats.length;
  const tutor = useTutor(source, words.tutor.whyQuestion, play.submission);
  const { exit, hrefOf } = placesOf(source, view.topicNumber);
  const brand: CSSProperties = view.brandColor
    ? ({ "--brand": view.brandColor } as CSSProperties)
    : {};
  const graded = view.beats.filter((b) => b.gradable).length;
  return (
    <PlayerContext.Provider value={ctx}>
      <LessonWordsContext.Provider value={words.lesson}>
        <div className="player" style={brand}>
          <TopBar
            route={ctx.t(view.routeTitle)}
            exit={exit}
            at={done ? total : play.index}
            total={total}
            xp={view.xp.topic + play.xp.gained}
            {...tutorButton(source, tutor.open)}
          />
          <div className="p-body">
            {reviewWords ? null : <Outline view={view} hrefOf={hrefOf} />}
            <main className="p-main">
              <div className="p-content" key={done ? "end" : play.beat?.id}>
                <Stage
                  view={view}
                  flow={flow}
                  places={{ exit, hrefOf }}
                  graded={graded}
                  reviewWords={reviewWords}
                />
              </div>
              {done || !play.beat || play.result ? null : (
                <Footer primary={primary} failed={failed} />
              )}
              {play.result && !done ? (
                <Sheet
                  result={play.result}
                  onContinue={next}
                  onRetry={play.result.correct === false ? () => play.setResult(null) : null}
                  onAskWhy={tutor.askWhy}
                />
              ) : null}
            </main>
            <TutorOf
              source={source}
              topic={view.topicNumber}
              beat={play.index}
              perDay={view.tutorPerDay}
              practiceOffer={view.tutorPractice ?? null}
              pending={tutor.pending}
              onPendingTaken={tutor.takePending}
              isOpen={tutor.isOpen}
              onClose={tutor.close}
            />
          </div>
        </div>
      </LessonWordsContext.Provider>
    </PlayerContext.Provider>
  );
}

/** What fills the column: the beat on screen, or the ending once the last is answered. */
function Stage({
  view,
  flow,
  places,
  graded,
  reviewWords,
}: {
  view: PlayView;
  flow: ReturnType<typeof useFlow>;
  places: ReturnType<typeof placesOf>;
  graded: number;
  reviewWords?: ReviewText;
}) {
  const { play, end, review, done } = flow;
  if (done && reviewWords) {
    return <ReviewSummary words={reviewWords} firstTry={play.firstTry} graded={graded} />;
  }
  if (done) {
    return (
      <Summary
        view={view}
        xp={play.xp.gained}
        routeXp={play.xp.route}
        firstTry={play.firstTry}
        graded={graded}
        missing={end.missing?.length ?? 0}
        nextHref={view.next ? places.hrefOf(view.next.number) : null}
        exit={places.exit}
        onReview={review}
      />
    );
  }
  return play.beat ? (
    <Beat
      props={{ beat: play.beat, result: play.result, setSubmission: play.setSubmission }}
      index={play.index}
      total={view.beats.length}
    />
  ) : null;
}

/** The tutor answers about a student's own enrollment; a draft's practice has none. */
const tutorButton = (source: PlaySource, open: () => void) =>
  source.kind === "enrollment" ? { onTutor: open } : {};

function TutorOf({
  source,
  perDay,
  ...rest
}: {
  source: PlaySource;
  topic: number;
  beat: number;
  perDay?: number;
  practiceOffer: "open" | "plus" | null;
  pending: TutorAsk | null;
  onPendingTaken: () => void;
  isOpen: boolean;
  onClose: () => void;
}) {
  return source.kind === "enrollment" && perDay !== undefined ? (
    <Tutor enrollmentId={source.enrollmentId} perDay={perDay} {...rest} />
  ) : null;
}

function Footer({ primary, failed }: { primary: Primary; failed: boolean }) {
  const { words } = usePlayer();
  const label =
    primary.label === "check"
      ? words.check
      : primary.label === "send"
        ? words.sendAnswer
        : words.continue;
  return (
    <footer className="p-foot">
      {failed ? (
        <p className="p-note p-warn" role="alert">
          <Icon name="warn" /> {words.failed}
        </p>
      ) : (
        <p className="p-foot-hint" aria-hidden="true">
          <kbd className="p-kbd">Enter</kbd>
        </p>
      )}
      <button
        type="button"
        className="p-primary p-wide"
        disabled={primary.disabled}
        onClick={() => primary.run()}
      >
        {label}
      </button>
    </footer>
  );
}
