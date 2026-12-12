import type { Piece } from "@learning-routes/core/content/explainer";
import type { ReactNode } from "react";

// The eight pieces an explainer is made of (Platform STEP 24 §2), drawn once and driven by the
// frame: how many parts are on screen, and how many words of each phrase the voice has said.
// Parts not yet shown keep their place, so nothing jumps when they arrive.

export interface PieceProps {
  piece: Piece;
  shown: number;
  lit: number[];
  text: (value: unknown) => string;
}

const on = (visible: boolean) => (visible ? "is-on" : "is-off");

/** One word; its leading space stays outside the colour, so a lit word never takes its gap along. */
function Word({ state, children }: { state: string; children: string }) {
  const space = children.startsWith(" ") ? " " : "";
  return (
    <>
      {space}
      <span className={`w ${state}`}>{children.trimStart()}</span>
    </>
  );
}

/** A phrase in the language being taught, each word lit as the voice says it. */
function Said({ words, lit, quiet = false }: { words: string; lit: number; quiet?: boolean }) {
  const parts = words.split(" ");
  const said = Math.floor(lit);
  const now = lit > said ? said : -1;
  return (
    <span className={`xp-said ${quiet ? "is-quiet" : ""}`}>
      {parts.map((word, index) => (
        <Word key={index} state={index === now ? "now" : index < said ? "said" : ""}>
          {index === 0 ? word : ` ${word}`}
        </Word>
      ))}
    </span>
  );
}

/** "gud *MOR*-ning": the stressed part between asterisks, set apart. */
function Sound({ sound }: { sound: string }) {
  return (
    <>
      {sound
        .split("*")
        .map((part, index) =>
          index % 2 === 1 ? <b key={index}>{part}</b> : <span key={index}>{part}</span>,
        )}
    </>
  );
}

function Mark({ kind }: { kind: "yes" | "no" }) {
  return (
    <svg className={`xp-mark xp-mark-${kind}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={kind === "yes" ? "M5 12.5l4.5 4.5L19 7.5" : "M7 7l10 10M17 7L7 17"} />
    </svg>
  );
}

function Title({ piece, shown, text }: PieceProps & { piece: Extract<Piece, { kind: "title" }> }) {
  return (
    <div className="xp-piece xp-title">
      <h3>{text(piece.heading)}</h3>
      {piece.line ? <p className={on(shown >= 1)}>{text(piece.line)}</p> : null}
    </div>
  );
}

function Phrase({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "phrase" }> }) {
  const soundAt = piece.sound ? 1 : 0;
  return (
    <div className="xp-piece xp-phrase">
      <p className="xp-big">
        <Said words={piece.words} lit={lit[0] ?? 0} quiet />
      </p>
      {piece.sound ? (
        <p className={`xp-sound ${on(shown >= soundAt)}`}>
          <Sound sound={piece.sound} />
        </p>
      ) : null}
      <p className={`xp-meaning ${on(shown >= soundAt + 1)}`}>{text(piece.meaning)}</p>
    </div>
  );
}

function Timeline({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "timeline" }> }) {
  const n = piece.items.length;
  const at = Math.max(0, Math.min(n - 1, shown - 1));
  return (
    <div className={`xp-piece xp-timeline xp-n-${n}`}>
      <div className="xp-sky" aria-hidden="true">
        <i className={`xp-sun xp-at-${at} ${on(shown >= 1)}`} />
      </div>
      <ol className="xp-rows">
        {piece.items.map((item, index) => (
          <li
            key={item.words}
            className={`${on(shown > index)} ${index === shown - 1 ? "is-now" : ""}`}
          >
            <b>
              <Said words={item.words} lit={lit[index] ?? 0} />
            </b>
            <span>{text(item.note)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Compare({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "compare" }> }) {
  return (
    <div className="xp-piece xp-compare">
      {[piece.a, piece.b].map((side, index) => (
        <div key={side.words} className={`xp-side xp-side-${index}`}>
          <span className="xp-tag">{text(side.tag)}</span>
          <div className={`xp-side-in ${on(shown > index)}`}>
            <b>
              <Said words={side.words} lit={lit[index] ?? 0} />
            </b>
            <span className="xp-note">{text(side.note)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Dialogue({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "dialogue" }> }) {
  const [left, right] = piece.people;
  return (
    <div className="xp-piece xp-dialogue">
      <p className="xp-people">
        <span className="xp-person xp-from-left">
          <span className="xp-who">{left.slice(0, 1)}</span>
          {left}
        </span>
        <span className="xp-person xp-from-right">
          <span className="xp-who">{right.slice(0, 1)}</span>
          {right}
        </span>
      </p>
      {piece.lines.map((line, index) => {
        const side = line.by === left ? "left" : "right";
        return (
          <div key={index} className={`xp-line xp-from-${side} ${on(shown > index)}`}>
            <span className="xp-who" aria-hidden="true">
              {line.by.slice(0, 1)}
            </span>
            <p>
              <span className="xp-by">{line.by}</span>
              <Said words={line.words} lit={lit[index] ?? 0} />
              <span className="xp-note">{text(line.meaning)}</span>
            </p>
          </div>
        );
      })}
    </div>
  );
}

function Mistake({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "mistake" }> }) {
  return (
    <div className="xp-piece xp-mistake">
      <p className="xp-context">{text(piece.context)}</p>
      <p className={`xp-wrong ${shown >= 1 ? "is-cut" : ""}`}>
        <Mark kind="no" />
        <s>
          <Said words={piece.wrong} lit={lit[0] ?? 0} />
        </s>
      </p>
      <p className={`xp-right ${on(shown >= 2)}`}>
        <Mark kind="yes" />
        <Said words={piece.right} lit={lit[1] ?? 0} />
      </p>
      <p className={`xp-why ${on(shown >= 3)}`}>{text(piece.why)}</p>
    </div>
  );
}

function Pattern({
  piece,
  shown,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "pattern" }> }) {
  return (
    <div className="xp-piece xp-pattern">
      {piece.rows.map((row, index) => (
        <p key={row.cells.join(" ")} className={`xp-row ${on(shown > index)}`}>
          {row.cells.map((cell, cellIndex) => (
            <span key={cell} className={cellIndex === row.cells.length - 1 ? "xp-key" : ""}>
              {cell}
            </span>
          ))}
          {row.note ? <span className="xp-note">{text(row.note)}</span> : null}
        </p>
      ))}
      {piece.short ? (
        <p className={`xp-short ${on(shown > piece.rows.length)}`}>{piece.short}</p>
      ) : null}
    </div>
  );
}

function List({
  piece,
  shown,
  lit,
  text,
}: PieceProps & { piece: Extract<Piece, { kind: "list" }> }) {
  return (
    <ul className="xp-piece xp-list">
      {piece.items.map((item, index) => (
        <li key={item.words} className={on(shown > index)}>
          <b>
            <Said words={item.words} lit={lit[index] ?? 0} />
          </b>
          <span className="xp-note">{text(item.note)}</span>
        </li>
      ))}
    </ul>
  );
}

export function PieceView(props: PieceProps): ReactNode {
  const { piece } = props;
  switch (piece.kind) {
    case "title":
      return <Title {...props} piece={piece} />;
    case "phrase":
      return <Phrase {...props} piece={piece} />;
    case "timeline":
      return <Timeline {...props} piece={piece} />;
    case "compare":
      return <Compare {...props} piece={piece} />;
    case "dialogue":
      return <Dialogue {...props} piece={piece} />;
    case "mistake":
      return <Mistake {...props} piece={piece} />;
    case "pattern":
      return <Pattern {...props} piece={piece} />;
    case "list":
      return <List {...props} piece={piece} />;
  }
}
