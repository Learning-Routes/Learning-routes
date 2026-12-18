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

export default function TutorPanel({
  enrollmentId,
  topic,
  beat,
  perDay,
  pending,
  onPendingTaken,
  onClose,
}: {
  enrollmentId: string;
  topic: number;
  beat: number | null;
  perDay: number;
  pending: TutorAsk | null;
  onPendingTaken: () => void;
  onClose: () => void;
}) {
  const { tutor: words } = usePlayer();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  // Each new word scrolls the answer into view.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);

  const send = async (question: string, lastAnswer: string | null = null) => {
    const asked = question.trim();
    if (asked === "" || isBusy) {
      return;
    }
    setIsBusy(true);
    setDraft("");
    const history = historyOf(turns);
    setTurns((before) => [...before, { who: "me", text: asked }, { who: "tutor", text: "" }]);
    const answerWith = (text: string, failed = false) =>
      setTurns((before) => [...before.slice(0, -1), { who: "tutor", text, failed }]);
    try {
      const refused = await ask(
        {
          enrollment_id: enrollmentId,
          topic,
          beat,
          question: asked,
          last_answer: lastAnswer,
          history,
        },
        answerWith,
      );
      if (refused !== null) {
        answerWith(refused || words.failed, true);
      }
    } catch {
      answerWith(words.failed, true);
    }
    setIsBusy(false);
  };
  useSendPending(pending, onPendingTaken, send);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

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
        <p className="t-msg t-tutor">{words.hello}</p>
        {turns.length === 0 ? <Starters starters={words.starters} onAsk={send} /> : null}
        <Turns turns={turns} thinking={words.thinking} />
        <div ref={end} />
      </div>
      <form className="t-ask" onSubmit={submit}>
        <input
          className="t-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={QUESTION_CHARS}
          placeholder={words.placeholder}
          aria-label={words.placeholder}
          enterKeyHint="send"
        />
        <button type="submit" className="t-send" disabled={isBusy || draft.trim() === ""}>
          {words.send}
        </button>
      </form>
      <p className="t-note">{fill(words.perDay, { n: perDay })}</p>
    </>
  );
}
