import type { RouteMapView } from "@learning-routes/core/actions/route-map";
import type { RouteMapText } from "@learning-routes/core/copy/route-map";
import type { LocaleCode } from "@learning-routes/core/locales";
import { layoutRouteMap } from "@learning-routes/route-map/layout";
import type { LayoutNode } from "@learning-routes/route-map/layout-model";
import { buildPaths } from "@learning-routes/route-map/paths";
import { buildTree, type Stage } from "@learning-routes/route-map/route-tree";
import { filled, inLocale } from "../storefront/words";
import {
  inflate,
  LEASH_MARGIN,
  PANEL_PAD,
  type Scene,
  type SceneChip,
  type SceneNode,
  type ScenePop,
  TERRAIN_PAD,
  type TopicState,
} from "./scene";

// A route's map, placed on the server: modules down a spine, each with its topics in rows that
// snake across its panel, and the line the learner has travelled. The page receives boxes and
// paths, and the words each mark says; the browser only moves the camera over them.

/** The layout's sizes, as the map has always had them. */
const OPTIONS = {
  labelWidth: 124,
  labelLineHeight: 16,
  labelLines: 2,
  labelGap: 8,
  moduleLabelWidth: 160,
  rootWidth: 420,
  rootHeight: 64,
  rootGap: 52,
  rootX: 18,
  moduleDiameter: 52,
  stepDiameter: 44,
  reinforcementDiameter: 28,
  cellGap: 16,
  rowGap: 36,
  gutter: 84,
  moduleGap: 76,
  fanGutter: 20,
  fanGap: 8,
  fanRowGap: 20,
  rowSize: 4,
  fanRowSize: 3,
  wave: 16,
} as const;
interface Context {
  view: RouteMapView;
  locale: LocaleCode;
  words: RouteMapText;
  hrefOf: (topic: number) => string;
}

const title = (context: Context, text: RouteMapView["routeTitle"]) =>
  inLocale(text, context.locale, context.view.sourceLocale);

/** The title of the module a topic is in: its id is the module's place, `m:<index>`. */
function moduleTitle(context: Context, node: LayoutNode): string {
  const module = context.view.modules[Number(node.moduleId?.slice(2))];
  return module ? title(context, module.title) : "";
}

function stagesOf(context: Context): Stage[] {
  const { view } = context;
  return view.modules.map((module, index) => ({
    module_id: index,
    readable: !module.locked,
    label: title(context, module.title),
    topics: module.topics.map((topic) => ({
      id: topic.number,
      name: title(context, topic.title),
      status: topic.done ? "completed" : "available",
      current: !view.finished && topic.number === view.current,
    })),
  }));
}

function stateOf(topic: NonNullable<LayoutNode["topic"]>): TopicState {
  if (topic.status === "completed") {
    return "completed";
  }
  return topic.current === true ? "current" : "available";
}

function popOf(context: Context, node: LayoutNode, state: TopicState, total: number): ScenePop {
  const { words } = context;
  const topic = node.topic as NonNullable<LayoutNode["topic"]>;
  const module = moduleTitle(context, node);
  const eyebrow = filled(words.step, { module, step: node.ordinal ?? 1, total });
  if (!node.readable) {
    return {
      eyebrow,
      title: String(topic.name),
      status: words.locked,
      action: words.notYet,
      href: null,
    };
  }
  const said = {
    completed: [words.done, words.review],
    current: [words.here, words.carryOn],
    available: [words.available, words.open],
  }[state];
  return {
    eyebrow,
    title: String(topic.name),
    status: said[0] as string,
    action: said[1] as string,
    href: context.hrefOf(Number(topic.id)),
  };
}

function topicNode(context: Context, node: LayoutNode, totals: Map<string, number>): SceneNode {
  const topic = node.topic as NonNullable<LayoutNode["topic"]>;
  const state = stateOf(topic);
  const locked = !node.readable;
  return {
    id: node.id,
    kind: "step",
    module: node.moduleId ?? "",
    box: { x: node.x, y: node.y, w: node.w, h: node.h },
    cx: node.cx,
    cy: node.cy,
    d: OPTIONS.stepDiameter,
    label: String(topic.name),
    state,
    locked,
    ordinal: node.ordinal,
    href: locked ? undefined : context.hrefOf(Number(topic.id)),
    pop: popOf(context, node, state, totals.get(node.moduleId ?? "") ?? 0),
  };
}

function moduleNode(node: LayoutNode): SceneNode {
  return {
    id: node.id,
    kind: "module",
    module: node.id,
    box: { x: node.x, y: node.y, w: node.w, h: node.h },
    cx: node.cx,
    cy: node.cy,
    d: OPTIONS.moduleDiameter,
    label: String(node.stage?.label ?? ""),
    locked: !node.readable,
  };
}

function chipsOf(context: Context, nodes: LayoutNode[], panels: Scene["panels"]): SceneChip[] {
  const { words, view } = context;
  return nodes.map((node, index) => {
    const module = view.modules[index] as RouteMapView["modules"][number];
    const total = module.topics.length;
    const done = module.topics.filter((topic) => topic.done).length;
    const counted = total === 1 ? words.topics.one : words.topics.other;
    return {
      moduleId: node.id,
      x: node.cx,
      y: (panels[index] as Scene["panels"][number]).box.y,
      locked: module.locked,
      num: String(index + 1).padStart(2, "0"),
      detail: module.locked
        ? filled(counted, { count: total })
        : filled(words.topicsDone, { done, total }),
    };
  });
}

function carryOnOf(
  context: Context,
  nodes: LayoutNode[],
  totals: Map<string, number>,
): Scene["carryOn"] {
  const { view, words } = context;
  const here = view.finished ? undefined : nodes.find((node) => node.id === `s:${view.current}`);
  if (!here?.topic) {
    return null;
  }
  return {
    eyebrow: filled(words.continueAt, {
      module: moduleTitle(context, here),
      step: here.ordinal ?? 1,
      total: totals.get(here.moduleId ?? "") ?? 0,
    }),
    title: String(here.topic.name),
    href: context.hrefOf(view.current),
  };
}

/** The map of one learner's route: what the page draws and what the camera moves over. */
export function routeScene(
  view: RouteMapView,
  locale: LocaleCode,
  words: RouteMapText,
  hrefOf: (topic: number) => string,
): Scene {
  const context: Context = { view, locale, words, hrefOf };
  const tree = buildTree({ title: title(context, view.routeTitle) }, stagesOf(context));
  const layout = layoutRouteMap(tree, OPTIONS);
  const current = view.finished ? null : view.current;
  const paths = buildPaths(layout, tree, current, {
    gutter: OPTIONS.gutter,
    reinforcementDiameter: OPTIONS.reinforcementDiameter,
    panelPad: PANEL_PAD,
  });
  const totals = new Map(view.modules.map((module, index) => [`m:${index}`, module.topics.length]));
  const modules = layout.nodes.filter((node) => node.kind === "module");
  const panels = paths.panels.map((panel) => ({ box: panel.box, locked: panel.locked }));
  const root = layout.nodes.find((node) => node.kind === "root") as LayoutNode;
  return {
    bounds: layout.bounds,
    world: inflate(layout.bounds, PANEL_PAD * 2 + LEASH_MARGIN),
    terrain: inflate(layout.bounds, TERRAIN_PAD),
    frame: inflate(layout.bounds, PANEL_PAD * 2),
    panels,
    tracks: paths.spine.concat(paths.route).map((path) => path.d),
    lockedTracks: paths.routeLocked.map((path) => path.d),
    travelled: paths.spineTravelled.concat(paths.travelled).map((path) => path.d),
    chevrons: paths.chevrons.map(({ x, y, angle }) => ({ x, y, angle })),
    origin: paths.origin,
    root: { x: root.x, y: root.y, w: root.w, h: root.h, cx: root.cx, cy: root.cy },
    nodes: layout.nodes.flatMap((node) => {
      if (node.kind === "module") {
        return [moduleNode(node)];
      }
      return node.kind === "step" ? [topicNode(context, node, totals)] : [];
    }),
    chips: chipsOf(context, modules, panels),
    modules: layout.modules.map((module) => ({ id: module.id, box: module.box })),
    current: current === null ? null : `s:${current}`,
    carryOn: carryOnOf(context, layout.nodes, totals),
  };
}
