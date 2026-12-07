import type { RouteMapText } from "@learning-routes/core/copy/route-map";
import { useEffect, useRef } from "react";
import { JourneyMap } from "./journey-map";
import type { Scene, SceneChip, SceneNode } from "./scene";

// A route's map, full screen: the route's name where the line starts, each module on its panel
// with its topics in rows, and the camera over it all (journey-map.ts). The server renders every
// mark; the script places them and moves the camera, so without it the marks are a plain list.

const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const LOCK = "M8 10V7a4 4 0 0 1 8 0v3M4 10h16v11H4z";

function Glyph({ d, size }: { d: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Mark({ node }: { node: SceneNode }) {
  const here = node.state === "current";
  let inside: React.ReactNode = <span className="jm-node__num">{node.ordinal}</span>;
  if (node.kind === "module") {
    inside = node.locked ? <Glyph d={LOCK} size={16} /> : null;
  } else if (node.locked) {
    inside = <Glyph d={LOCK} size={14} />;
  } else if (node.state === "completed") {
    inside = <Glyph d={CHECK} size={18} />;
  }
  return (
    <span className="jm-node__dot" aria-hidden="true">
      {here ? <span className="jm-node__orbit" /> : null}
      {here ? <span className="jm-node__ping" /> : null}
      {inside}
    </span>
  );
}

function Node({ node, words }: { node: SceneNode; words: RouteMapText }) {
  const said = { completed: words.done, current: words.here, available: words.available };
  const className = [
    "jm-node",
    `jm-node--${node.kind}`,
    node.state ? `jm-node--${node.state}` : "",
    node.locked ? (node.kind === "module" ? "jm-node--locked" : "jm-node--masked") : "",
  ]
    .filter(Boolean)
    .join(" ");
  const label = <span className="jm-node__label">{node.label}</span>;
  if (node.href) {
    // What it is said in words, after its name: the mark alone shows it.
    return (
      <a className={className} href={node.href} data-node-id={node.id} draggable={false}>
        <Mark node={node} />
        <span className="jm-node__label">
          {node.label}
          {node.state ? <span className="jm-said">{`, ${said[node.state]}`}</span> : null}
        </span>
      </a>
    );
  }
  if (node.kind === "step") {
    return (
      <div
        className={className}
        data-node-id={node.id}
        role="img"
        aria-label={`${node.label}, ${words.locked}`}
      >
        <Mark node={node} />
        {label}
      </div>
    );
  }
  return (
    <div className={className} data-node-id={node.id}>
      <Mark node={node} />
      {label}
    </div>
  );
}

function Chip({ chip, title, words }: { chip: SceneChip; title: string; words: RouteMapText }) {
  return (
    <button
      type="button"
      className={chip.locked ? "jm-chip jm-chip--locked" : "jm-chip"}
      data-module-node-id={chip.moduleId}
    >
      <b>{chip.num}</b>
      <span className="jm-said">{` ${title}${chip.locked ? `, ${words.locked}` : ""}`}</span>
      <span>·</span>
      {chip.locked ? <Glyph d={LOCK} size={11} /> : null}
      <span>{chip.detail}</span>
    </button>
  );
}

function Ground({ scene }: { scene: Scene }) {
  const { frame, origin } = scene;
  const tick = 12;
  const inset = 7;
  return (
    <svg
      className="jm-edges"
      aria-hidden="true"
      viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
      width={frame.w}
      height={frame.h}
    >
      {scene.panels.map(({ box, locked }) => (
        <g key={box.y}>
          <rect className="jm-panel" x={box.x} y={box.y} width={box.w} height={box.h} rx={22} />
          {locked
            ? null
            : (
                [
                  [box.x + inset, box.y + inset, 1, 1],
                  [box.x + box.w - inset, box.y + inset, -1, 1],
                  [box.x + inset, box.y + box.h - inset, 1, -1],
                  [box.x + box.w - inset, box.y + box.h - inset, -1, -1],
                ] as const
              ).map(([x, y, sx, sy]) => (
                <path
                  key={`${x} ${y}`}
                  className="jm-tick"
                  d={`M ${x} ${y + sy * tick} L ${x} ${y} L ${x + sx * tick} ${y}`}
                />
              ))}
        </g>
      ))}
      <Here scene={scene} />
      {scene.tracks.map((d) => (
        <path key={d} className="jm-track" d={d} />
      ))}
      {scene.lockedTracks.map((d) => (
        <path key={d} className="jm-track jm-track--locked" d={d} />
      ))}
      {scene.chevrons.map(({ x, y, angle }) => (
        <path
          key={`${x} ${y}`}
          className="jm-chevron"
          d="M -3 -4 L 2 0 L -3 4"
          transform={`translate(${x} ${y}) rotate(${angle})`}
        />
      ))}
      {scene.travelled.map((d) => (
        <path key={`glow ${d}`} className="jm-glow" d={d} pathLength={1} />
      ))}
      {scene.travelled.map((d) => (
        <path key={d} className="jm-travelled" d={d} pathLength={1} />
      ))}
      <path className="jm-origin" d={`M ${origin.x} ${origin.y} l 6 6 l -6 6 l -6 -6 Z`} />
    </svg>
  );
}

/** The soft light around the topic the learner is on. */
function Here({ scene }: { scene: Scene }) {
  const node = scene.nodes.find((each) => each.id === scene.current);
  if (!node) {
    return null;
  }
  return (
    <>
      <defs>
        <radialGradient id="jm-curglow">
          <stop offset="0" className="jm-curglow-stop" />
          <stop offset="1" className="jm-curglow-stop jm-curglow-stop--end" />
        </radialGradient>
      </defs>
      <circle className="jm-curglow" cx={node.cx} cy={node.cy} r={150} fill="url(#jm-curglow)" />
    </>
  );
}

export interface RouteMapProps {
  scene: Scene;
  words: RouteMapText;
  title: string;
  /** The route's size, under its name. */
  size: string;
  /** The overlays: the legend, where to carry on, and the controls. */
  children: React.ReactNode;
}

export function RouteMap({ scene, words, title, size, children }: RouteMapProps) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = frame.current;
    if (!element) {
      return;
    }
    const map = new JourneyMap(element, scene);
    return () => map.end();
  }, [scene]);
  const titles = new Map(
    scene.nodes.filter((n) => n.kind === "module").map((n) => [n.id, n.label]),
  );
  return (
    <div className="jm" ref={frame}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the map is moved from the keyboard once it has focus. */}
      <section className="jm-viewport" tabIndex={0} aria-label={words.region}>
        <div className="jm-world">
          <svg className="jm-terrain" aria-hidden="true" />
          <Ground scene={scene} />
          <div className="jm-nodes">
            <div className="jm-root" data-node-id="root">
              <span className="jm-root__eyebrow">{words.yourRoute}</span>
              <h1 className="jm-root__title">{title}</h1>
              <span className="jm-root__meta">{size}</span>
            </div>
            {scene.chips.map((chip) => (
              <section
                key={chip.moduleId}
                className="jm-module"
                aria-label={titles.get(chip.moduleId)}
              >
                <Chip chip={chip} title={titles.get(chip.moduleId) ?? ""} words={words} />
                {scene.nodes
                  .filter((node) => node.module === chip.moduleId)
                  .map((node) => (
                    <Node key={node.id} node={node} words={words} />
                  ))}
              </section>
            ))}
          </div>
        </div>
      </section>
      <div id="jm-pop" className="jm-pop jm-glass" role="tooltip" aria-hidden="true" />
      {children}
    </div>
  );
}
