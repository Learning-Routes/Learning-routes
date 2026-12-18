import { fill } from "@learning-routes/core/copy/fill";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Icon, usePlayer } from "./shared";
import "./tutor-panel.css";
import { TUTOR_ASK } from "./tutor-path";

// The tutor's conversation (Platform STEP 20 §A): a question about the topic on screen, and an
// answer that arrives as it is written. The server keeps every limit; this only shows what it says.

/** A question asked from outside the panel (the wrong answer's sheet), sent once. */
export interface TutorAsk {
  question: string;
  lastAnswer: string | null;
}

interface Turn {
  who: "me" | "tutor";
  text: string;
  failed?: boolean;
}

const QUESTION_CHARS = 600;
const HISTORY_TURNS = 3;
const HISTORY_ANSWER_CHARS = 1_200;

/** One-tap questions for a learner who does not know what to ask yet. */
function Starters({ starters, onAsk }: { starters: string[]; onAsk: (q: string) => void }) {
  return (
    <div className="t-starters">
      {starters.map((starter) => (
        <button key={starter} type="button" className="t-starter" onClick={() => onAsk(starter)}>
          {starter}
        </button>
      ))}
    </div>
  );
}

/** The last answered questions, so a follow-up such as «another example» knows what came before. */
function historyOf(turns: Turn[]) {
  const pairs: { question: string; answer: string }[] = [];
  for (let i = 0; i + 1 < turns.length; i += 2) {
    const [me, tutor] = [turns[i], turns[i + 1]];
    if (me?.who === "me" && tutor?.who === "tutor" && !tutor.failed && tutor.text.trim() !== "") {
      pairs.push({ question: me.text, answer: tutor.text.slice(0, HISTORY_ANSWER_CHARS) });
    }
  }
  return pairs.slice(-HISTORY_TURNS);
}

/** Reads the answer as it streams, handing over what has arrived so far. */
async function ask(body: object, onText: (soFar: string) => void): Promise<string | null> {
  const answer = await fetch(TUTOR_ASK, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!answer.ok || !answer.body) {
    const said = (await answer.json().catch(() => null)) as { message?: string } | null;
    return said?.message ?? "";
  }
  const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
  let soFar = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return null;
    }
    soFar += value;
    onText(soFar);
  }
}

function Turns({ turns, thinking }: { turns: Turn[]; thinking: string }) {
  return turns.map((turn, index) => (
    <p
      key={index}
      className={`t-msg ${turn.who === "me" ? "t-me" : "t-tutor"}${turn.failed ? " is-failed" : ""}`}
    >
      {turn.text || thinking}
    </p>
  ));
}

/** A question handed over from the sheet goes out as soon as the panel holds it. */
function useSendPending(
  pending: TutorAsk | null,
  taken: () => void,
  send: (question: string, lastAnswer: string | null) => Promise<void>,
) {
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    if (pending) {
      taken();
      void sendRef.current(pending.question, pending.lastAnswer);
    }
  }, [pending, taken]);
}

interface Place {
  enrollmentId: string;
  topic: number;
  beat: number | null;
}

/** The panel's conversation: what was said, and sending the next question with what came before. */
function useThread(place: Place, practice: boolean, failedText: string) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  /** fresh: the question starts a new conversation (a wrong answer handed over mid-practice). */
  const send = async (question: string, lastAnswer: string | null = null, fresh = false) => {
    const asked = question.trim();
    if (asked === "" || isBusy) {
      return;
    }
    setIsBusy(true);
    const history = fresh ? [] : historyOf(turns);
    const mine: Turn[] = [
      { who: "me", text: asked },
      { who: "tutor", text: "" },
    ];
    setTurns((before) => (fresh ? mine : [...before, ...mine]));
    const answerWith = (text: string, failed = false) =>
      setTurns((before) => [...before.slice(0, -1), { who: "tutor", text, failed }]);
    const body = {
      enrollment_id: place.enrollmentId,
      topic: place.topic,
      beat: place.beat,
      question: asked,
      last_answer: lastAnswer,
      history,
      practice: practice && !fresh,
    };
    try {
      const refused = await ask(body, answerWith);
      if (refused !== null) {
        answerWith(refused || failedText, true);
      }
    } catch {
      answerWith(failedText, true);
    }
    setIsBusy(false);
  };
  return { turns, isBusy, send, clear: () => setTurns([]) };
}

/** On a language route: switch to a conversation in the language it teaches, or see it is Plus's. */
function PracticeSwitch({
  offer,
  practising,
  onSwitch,
}: {
  offer: "open" | "plus";
  practising: boolean;
  onSwitch: () => void;
}) {
  const { tutor: words } = usePlayer();
  if (offer === "plus") {
    return <p className="t-note t-practice-plus">{words.practicePlus}</p>;
  }
  return (
    <button
      type="button"
      className="t-starter t-practice"
      aria-pressed={practising}
      onClick={onSwitch}
    >
      {practising ? words.practiceOff : words.practice}
    </button>
  );
}

export default function TutorPanel({
  perDay,
  practiceOffer,
  pending,
  onPendingTaken,
  onClose,
  ...place
}: Place & {
  perDay: number;
  practiceOffer: "open" | "plus" | null;
  pending: TutorAsk | null;
  onPendingTaken: () => void;
  onClose: () => void;
}) {
  const { tutor: words } = usePlayer();
  const [draft, setDraft] = useState("");
  const [practising, setPractising] = useState(false);
  const thread = useThread(place, practising, words.failed);
  const end = useRef<HTMLDivElement>(null);
  // Each new word scrolls the answer into view.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [thread.turns]);
  useSendPending(pending, onPendingTaken, (question, lastAnswer) => {
    setPractising(false);
    return thread.send(question, lastAnswer, practising);
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setDraft("");
    void thread.send(draft);
  };
  const switchMode = () => {
    thread.clear();
    setPractising(!practising);
  };
  const placeholder = practising ? words.practicePlaceholder : words.placeholder;

  return (
    <>
      <button
        type="button"
        className="p-icon-btn t-close"
        aria-label={words.close}
        onClick={onClose}
      >
        <Icon name="close" size={18} />
      </button>
      <div className="p-tutor-body t-thread" aria-live="polite">
        <p className="t-msg t-tutor">{practising ? words.practiceHello : words.hello}</p>
        {thread.turns.length === 0 && !practising ? (
          <Starters starters={words.starters} onAsk={thread.send} />
        ) : null}
        {practiceOffer && thread.turns.length === 0 ? (
          <PracticeSwitch offer={practiceOffer} practising={practising} onSwitch={switchMode} />
        ) : null}
        <Turns turns={thread.turns} thinking={words.thinking} />
        {practising && thread.turns.length > 0 ? (
          <PracticeSwitch offer="open" practising onSwitch={switchMode} />
        ) : null}
        <div ref={end} />
      </div>
      <form className="t-ask" onSubmit={submit}>
        <input
          className="t-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={QUESTION_CHARS}
          placeholder={placeholder}
          aria-label={placeholder}
          enterKeyHint="send"
        />
        <button type="submit" className="t-send" disabled={thread.isBusy || draft.trim() === ""}>
          {words.send}
        </button>
      </form>
      <p className="t-note">{fill(words.perDay, { n: perDay })}</p>
    </>
  );
}
