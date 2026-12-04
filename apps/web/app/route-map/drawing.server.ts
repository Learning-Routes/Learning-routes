import type { RouteMapView } from "@learning-routes/core/actions/route-map";
import type { LocaleCode } from "@learning-routes/core/locales";
import { layoutRouteMap } from "@learning-routes/route-map/layout";
import { buildPaths } from "@learning-routes/route-map/paths";
import { buildTree } from "@learning-routes/route-map/route-tree";
import { inLocale } from "../storefront/words";

// A route's map, placed and drawn into plain shapes on the server: the page receives paths and
// boxes, never the code that works them out. Modules go down a spine, each with its topics in
// rows that snake across its panel.

/** The drawing's sizes. The label box is what the page's CSS clamps to. */
const MAP = {
  labelWidth: 132,
  labelLineHeight: 17,
  labelLines: 2,
  labelGap: 8,
  moduleLabelWidth: 168,
  // The route's name is the page's heading: here its place is only where the line starts.
  rootWidth: 24,
  rootHeight: 20,
  rootGap: 34,
  rootX: -12,
  moduleDiameter: 52,
  stepDiameter: 44,
  reinforcementDiameter: 28,
  cellGap: 16,
  rowGap: 36,
  gutter: 84,
  moduleGap: 76,
  rowSize: 4,
  wave: 16,
} as const;
const PANEL_PAD = 18;

type NodeState = "done" | "here" | "ahead" | "locked";

export interface DrawnNode {
  kind: "module" | "step";
  /** The whole cell: the mark, and the label under it. */
  x: number;
  y: number;
  w: number;
  cx: number;
  cy: number;
  label: string;
  state: NodeState;
  /** A topic's place in its module, the number its mark shows. */
  ordinal?: number;
  /** Where a topic opens; a locked one opens nowhere. */
  href?: string;
}

export interface MapDrawing {
  bounds: { x: number; y: number; w: number; h: number };
  panels: { x: number; y: number; w: number; h: number; locked: boolean; count: string }[];
  tracks: string[];
  lockedTracks: string[];
  travelled: string[];
  chevrons: { x: number; y: number; angle: number }[];
  origin: { x: number; y: number };
  nodes: DrawnNode[];
  /** The centre of where the learner is, to open the map on; null once the route is finished. */
  here: { x: number; y: number } | null;
}

type Box = MapDrawing["bounds"];

/** The smallest box that holds them all, with a margin around it. */
function around(boxes: Box[], margin: number): Box {
  const left = Math.min(...boxes.map((box) => box.x)) - margin;
  const top = Math.min(...boxes.map((box) => box.y)) - margin;
  const right = Math.max(...boxes.map((box) => box.x + box.w)) + margin;
  const bottom = Math.max(...boxes.map((box) => box.y + box.h)) + margin;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

type Placed = ReturnType<typeof layoutRouteMap>["nodes"][number];

const at = ({ x, y, w, cx, cy }: Placed) => ({ x, y, w, cx, cy });

function stateOf(node: Placed, current: number | null): NodeState {
  if (node.topic?.status === "completed") {
    return "done";
  }
  if (node.readable === false) {
    return "locked";
  }
  return Number(node.topic?.id) === current ? "here" : "ahead";
}

function drawn(
  node: Placed,
  current: number | null,
  hrefOf: (topicNumber: number) => string,
): DrawnNode | null {
  if (node.kind === "module") {
    const state = node.readable === false ? "locked" : "ahead";
    return { kind: "module", ...at(node), label: String(node.stage?.label ?? ""), state };
  }
  if (node.kind !== "step" || !node.topic) {
    return null;
  }
  const state = stateOf(node, current);
  return {
    kind: "step",
    ...at(node),
    label: String(node.topic.name ?? ""),
    state,
    ...(node.ordinal === undefined ? {} : { ordinal: node.ordinal }),
    ...(node.readable === false ? {} : { href: hrefOf(Number(node.topic.id)) }),
  };
}

/** The route as the placing code reads it: one stage per module, its topics by number. */
function stagesOf(view: RouteMapView, current: number | null, said: (text: Said) => string) {
  return view.modules.map((module, index) => ({
    module_id: index,
    readable: !module.locked,
    label: said(module.title),
    topics: module.topics.map((topic) => ({
      id: topic.number,
      name: said(topic.title),
      status: topic.done ? "completed" : module.locked ? "locked" : "available",
      current: topic.number === current,
    })),
  }));
}

type Said = Parameters<typeof inLocale>[0];

export function drawRouteMap(
  view: RouteMapView,
  locale: LocaleCode,
  words: { topicsDone: string },
  hrefOf: (topicNumber: number) => string,
): MapDrawing {
  const said = (text: Said) => inLocale(text, locale, view.sourceLocale);
  const current = view.finished ? null : view.current;
  const tree = buildTree({ title: said(view.routeTitle) }, stagesOf(view, current, said));
  const layout = layoutRouteMap(tree, MAP);
  const paths = buildPaths(layout, tree, current, {
    gutter: MAP.gutter,
    reinforcementDiameter: MAP.reinforcementDiameter,
    panelPad: PANEL_PAD,
  });
  const nodes = layout.nodes.flatMap((node) => drawn(node, current, hrefOf) ?? []);
  const here = nodes.find((node) => node.state === "here");
  return {
    bounds: around([layout.bounds, ...paths.panels.map((panel) => panel.box)], PANEL_PAD),
    panels: paths.panels.map((panel, index) => {
      const topics = view.modules[index]?.topics ?? [];
      const count = words.topicsDone
        .replace("{done}", String(topics.filter((topic) => topic.done).length))
        .replace("{total}", String(topics.length));
      return { ...panel.box, locked: panel.locked, count };
    }),
    tracks: [...paths.spine, ...paths.route].map((path) => path.d),
    lockedTracks: paths.routeLocked.map((path) => path.d),
    travelled: [...paths.spineTravelled, ...paths.travelled].map((path) => path.d),
    chevrons: paths.chevrons.map(({ x, y, angle }) => ({ x, y, angle })),
    origin: paths.origin,
    nodes,
    here: here ? { x: here.cx, y: here.cy } : null,
  };
}
