import type { RouteMapText } from "@learning-routes/core/copy/route-map";
import { useEffect, useRef } from "react";
import type { DrawnNode, MapDrawing } from "./drawing.server";
import { LiveMap, type MapControls } from "./live-map";

// A route's map as one drawing: the server sends it whole, so it shows before any script runs.
// Once the page is alive it can be dragged and zoomed (live-map.ts).

const RADIUS = { module: 26, step: 22 } as const;
const LABEL = { gap: 8, lineHeight: 17, lines: 2 };
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const LOCK = "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z";

function Mark({ node, said }: { node: DrawnNode; said?: string }) {
  const r = RADIUS[node.kind];
  const glyph = `translate(${node.cx - 9} ${node.cy - 9}) scale(0.75)`;
  return (
    <>
      {node.state === "here" ? (
        <circle className="rm-ring" cx={node.cx} cy={node.cy} r={r + 7} />
      ) : null}
      <circle className="rm-mark" cx={node.cx} cy={node.cy} r={r} />
      {node.state === "done" ? <path className="rm-glyph" d={CHECK} transform={glyph} /> : null}
      {node.state === "locked" ? <path className="rm-glyph" d={LOCK} transform={glyph} /> : null}
      {node.kind === "step" && (node.state === "ahead" || node.state === "here") ? (
        <text
          className="rm-num"
          x={node.cx}
          y={node.cy}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {node.ordinal}
        </text>
      ) : null}
      <foreignObject
        x={node.x}
        y={node.cy + r + LABEL.gap}
        width={node.w}
        height={LABEL.lineHeight * LABEL.lines}
      >
        <p className="rm-label">
          {node.label}
          {said ? <span className="rm-said">{`, ${said}`}</span> : null}
        </p>
      </foreignObject>
    </>
  );
}

function Node({ node, words }: { node: DrawnNode; words: RouteMapText }) {
  const state = { done: words.done, here: words.here, ahead: words.ahead, locked: words.locked };
  const className = `rm-node rm-${node.kind} is-${node.state}`;
  const name = `${node.label}, ${state[node.state]}`;
  return node.href ? (
    <a className={className} href={node.href} draggable={false}>
      <Mark node={node} said={state[node.state]} />
    </a>
  ) : (
    <svg className={className} role="img" aria-label={name} overflow="visible">
      <Mark node={node} />
    </svg>
  );
}

function Ground({ drawing }: { drawing: MapDrawing }) {
  const { origin } = drawing;
  return (
    <svg aria-hidden="true" overflow="visible">
      {drawing.panels.map((panel) => (
        <g key={panel.y} className={panel.locked ? "rm-panel is-locked" : "rm-panel"}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx={22} />
          <text x={panel.x + panel.w - 18} y={panel.y + 26} textAnchor="end">
            {panel.count}
          </text>
        </g>
      ))}
      {drawing.tracks.map((d) => (
        <path key={d} className="rm-track" d={d} />
      ))}
      {drawing.lockedTracks.map((d) => (
        <path key={d} className="rm-track is-locked" d={d} />
      ))}
      {drawing.chevrons.map(({ x, y, angle }) => (
        <path
          key={`${x}:${y}`}
          className="rm-chevron"
          d="M -3 -4 L 2 0 L -3 4"
          transform={`translate(${x} ${y}) rotate(${angle})`}
        />
      ))}
      {drawing.travelled.map((d) => (
        <path key={d} className="rm-travelled" d={d} pathLength={1} />
      ))}
      <path className="rm-origin" d={`M ${origin.x} ${origin.y} l 6 6 l -6 6 l -6 -6 Z`} />
    </svg>
  );
}

const TOOLS = [
  ["zoomIn", "M12 5v14M5 12h14"],
  ["zoomOut", "M5 12h14"],
  ["fit", "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"],
  ["whereIAm", "M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
] as const;

export function RouteMap({ drawing, words }: { drawing: MapDrawing; words: RouteMapText }) {
  const frame = useRef<HTMLElement>(null);
  const world = useRef<SVGSVGElement>(null);
  const controls = useRef<MapControls | null>(null);
  const { bounds } = drawing;
  useEffect(() => {
    if (!frame.current || !world.current) {
      return;
    }
    const live = new LiveMap(frame.current, world.current, { bounds, here: drawing.here });
    controls.current = live;
    return () => {
      controls.current = null;
      live.end();
    };
  }, [bounds, drawing.here]);
  return (
    <section className="rm" ref={frame} aria-label={words.region}>
      <svg
        ref={world}
        className="rm-world"
        viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
        width={bounds.w}
        height={bounds.h}
      >
        <title>{words.region}</title>
        <svg className="rm-terrain" aria-hidden="true" overflow="visible" />
        <Ground drawing={drawing} />
        {drawing.nodes.map((node) => (
          <Node key={`${node.kind}:${node.cx}:${node.cy}`} node={node} words={words} />
        ))}
      </svg>
      <div className="rm-tools">
        {TOOLS.filter(([name]) => name !== "whereIAm" || drawing.here).map(([name, d]) => (
          <button
            key={name}
            type="button"
            className="rm-tool"
            aria-label={words[name]}
            title={words[name]}
            onClick={() => controls.current?.[name]()}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d={d} />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}
