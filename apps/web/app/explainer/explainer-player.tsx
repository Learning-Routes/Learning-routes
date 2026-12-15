import type { ExplainerChapter } from "@learning-routes/core/content/explainer";
import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ChapterPlan, Clock } from "./explainer-clock";
import { type Answer, Bar, Chapters, Check } from "./explainer-controls";
import type { Frame } from "./explainer-frame";
import { PieceView } from "./explainer-pieces";
import { keyAction, loadPlace, usePlans, useStage, useTicker } from "./explainer-playback";
import { type Progress, useHeardSignal, useProgress } from "./explainer-progress";
import type { ExplainerProps } from "./explainer-text";
import "./explainer.css";
import "./explainer-ui.css";

// The player (Platform STEP 24 §4): one clock, the chapter's recording when there is one, and a
// picture that follows it. A chapter ends in its question, and the next opens on a right answer:
// the chapters go in order, and none is skipped (explainer-progress.ts).

/** Playing, pausing and moving through one chapter, on the clock the chapter's sound sets. */
function usePlayback(
  plan: ChapterPlan,
  chapter: ExplainerChapter | undefined,
  at: number,
  progress: Progress,
) {
  const clock = useRef(new Clock()).current;
  const audio = useRef<HTMLAudioElement>(null);
  const stage = useStage(chapter?.beats ?? [], plan);
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false);
  const { paint } = stage;
  const duration = plan.times.duration;
  const { heard, keep, limit } = progress;
  const save = useCallback((t: number) => keep(at, t), [keep, at]);
  const ask = useCallback(() => {
    heard(at, duration);
    clock.pause();
    clock.seek(duration);
    setPlaying(false);
    setAsking(true);
    paint(duration);
  }, [clock, duration, paint, heard, at]);
  useEffect(() => {
    clock.use(plan.audio ? audio.current : null);
    paint(clock.now());
  }, [clock, plan.audio, paint]);
  useTicker({ playing, clock, duration, paint, onEnd: ask, onSave: save });
  const play = useCallback(() => {
    void clock.play().then(() => setPlaying(true));
  }, [clock]);
  const pause = useCallback(() => {
    clock.pause();
    setPlaying(false);
    save(clock.now());
  }, [clock, save]);
  const seek = useCallback(
    (t: number) => {
      // Back anywhere; ahead only as far as the learner has heard, until the chapter is passed.
      const most = Math.min(limit(at, clock.now()), Math.max(0, duration - 0.05));
      const to = Math.min(Math.max(0, t), most);
      clock.seek(to);
      setAsking(false);
      paint(to);
    },
    [clock, duration, paint, limit, at],
  );
  return { clock, audio, stage, playing, asking, ask, play, pause, seek };
}

function Voice({
  src,
  audio,
  onEnded,
}: {
  src: string;
  audio: RefObject<HTMLAudioElement | null>;
  onEnded: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useMediaCaption: captions are drawn from the alignment, and the transcript follows
    <audio ref={audio} src={src} preload="auto" onEnded={onEnded} />
  );
}

function Stage({
  frame,
  chapter,
  captions,
  playing,
  text,
}: {
  frame: Frame;
  chapter: ExplainerChapter | undefined;
  captions: boolean;
  playing: boolean;
  text: ExplainerProps["text"];
}) {
  const piece = chapter?.beats[frame.beat]?.piece;
  return (
    // The picture repeats what the voice says; the transcript and the question carry it in words.
    <div className={`xp-stage ${playing ? "is-playing" : ""}`} aria-hidden="true">
      {piece ? (
        <div key={frame.beat} className="xp-scene">
          <PieceView piece={piece} shown={frame.shown} lit={frame.lit} text={text} />
        </div>
      ) : null}
      {captions && frame.caption.words.length > 0 ? (
        <p className="xp-caption">
          {frame.caption.words.map((word, index) => (
            <span key={index} className={index === frame.caption.now ? "now" : ""}>
              {word}{" "}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}

/** Which chapter is open, its question's answer, and opening another, at its place or playing. */
function useFlow(
  key: string,
  chapters: ExplainerChapter[],
  run: Playback,
  [at, setAt]: [number, (index: number) => void],
  progress: Progress,
) {
  const [answer, setAnswer] = useState<Answer>(null);
  const autoplay = useRef(false);
  const { seek, play, pause } = run;
  // Only a new chapter moves the place: a recording's timing arriving later must not undo a
  // question already on screen, so the latest seek and play are read through a ref.
  const latest = useRef({ seek, play });
  latest.current = { seek, play };
  useEffect(() => {
    const saved = loadPlace(key);
    latest.current.seek(saved?.chapter === at ? saved.at : 0);
    setAnswer(null);
    if (autoplay.current) {
      autoplay.current = false;
      latest.current.play();
    }
  }, [at, key]);
  const open = (index: number, start: boolean) => {
    if (!progress.isOpen(index)) {
      return;
    }
    pause();
    progress.write(index, 0);
    autoplay.current = start && index !== at;
    if (index === at) {
      seek(0);
      setAnswer(null);
      if (start) {
        play();
      }
    }
    setAt(index);
  };
  const pick = (index: number) => {
    const right = index === chapters[at]?.check.answer;
    setAnswer({ picked: index, right });
    if (right) {
      progress.pass(at);
    }
  };
  const next = () => (at + 1 < chapters.length ? open(at + 1, true) : open(0, false));
  return { answer, open, pick, next, retry: () => setAnswer(null) };
}

type Playback = ReturnType<typeof usePlayback>;

/** Everything the player shows and does, in one place for the markup below. */
function useExplainer({ explainer, id, locale, source }: ExplainerProps) {
  const { chapters } = explainer;
  const key = `lr:explainer:${id}`;
  const plans = usePlans(chapters, locale, source);
  const progress = useProgress(key, chapters.length);
  const [at, setAt] = useState(() =>
    Math.min(loadPlace(key)?.chapter ?? 0, progress.reached, chapters.length - 1),
  );
  const plan = plans[at] as ChapterPlan;
  const run = usePlayback(plan, chapters[at], at, progress);
  const flow = useFlow(key, chapters, run, [at, setAt], progress);
  const [captions, setCaptions] = useState(true);
  const [rate, setRate] = useState(1);
  const question = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (run.asking) {
      question.current?.focus();
    }
  }, [run.asking]);
  const toggle = () => {
    if (!run.asking) {
      (run.playing ? run.pause : run.play)();
    }
  };
  const actions = {
    toggle,
    back: () => run.seek(run.clock.now() - 5),
    forward: () => run.seek(run.clock.now() + 5),
    previous: () => at > 0 && flow.open(at - 1, false),
    next: () => at + 1 < chapters.length && flow.open(at + 1, false), // open() refuses a locked one
    captions: () => setCaptions((value) => !value),
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = keyAction(event.key, (event.target as HTMLElement).tagName);
    if (action) {
      event.preventDefault();
      actions[action]();
    }
  };
  const changeRate = (value: number) => setRate(run.clock.setRate(value));
  return {
    chapters,
    plans,
    plan,
    at,
    run,
    flow,
    progress,
    captions,
    rate,
    question,
    actions,
    onKey,
    changeRate,
  };
}

export default function ExplainerPlayer(props: ExplainerProps) {
  const { words, text } = props;
  const player = useExplainer(props);
  const { chapters, plans, plan, at, run, flow, progress, captions, rate, question } = player;
  const { actions, onKey, changeRate } = player;
  const chapter = chapters[at];
  const root = useHeardSignal(progress.reached >= chapters.length);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys are shortcuts; every action is also a button
    <div className="xp-player" onKeyDown={onKey} ref={root}>
      <div className="xp-frame">
        <Stage
          frame={run.stage.frame}
          chapter={chapter}
          captions={captions && !run.asking}
          playing={run.playing}
          text={text}
        />
        {run.asking && chapter ? (
          <Check
            chapter={chapter}
            answer={flow.answer}
            last={at === chapters.length - 1}
            words={words}
            text={text}
            heading={question}
            onPick={flow.pick}
            onRetry={flow.retry}
            onReplay={() => flow.open(at, true)}
            onNext={flow.next}
          />
        ) : null}
      </div>
      {plan.audio ? <Voice src={plan.audio} audio={run.audio} onEnded={run.ask} /> : null}
      <Bar
        words={words}
        playing={run.playing}
        duration={plan.times.duration}
        rate={rate}
        captions={captions}
        range={run.stage.range}
        time={run.stage.time}
        onToggle={actions.toggle}
        onSkip={(seconds) => run.seek(run.clock.now() + seconds)}
        onSeek={run.seek}
        onRate={changeRate}
        onCaptions={actions.captions}
      />
      <Chapters
        chapters={chapters}
        at={at}
        progress={progress}
        minutes={plans.map((each) => each.times.duration)}
        words={words}
        text={text}
        onPick={(index) => flow.open(index, false)}
      />
      <p className="xp-keys">{words.keys}</p>
    </div>
  );
}
