import type { Box } from "@learning-routes/route-map/layout-model";

// What the server sends the page to draw a route's map with (scene.server.ts works it out), and
// the sizes the page and the server share.

export const PANEL_PAD = 18;
/** How far past the drawing the camera may go. */
export const LEASH_MARGIN = 48;
/** How far the contour lines reach past the drawing. */
export const TERRAIN_PAD = 700;
/** The smallest a label may be drawn on screen, in pixels: the zoom stops there. */
export const MIN_LABEL_PX = 12;
export const LABEL_PX = 13;

export type TopicState = "completed" | "current" | "available";

export interface ScenePop {
  eyebrow: string;
  title: string;
  status: string;
  action: string;
  href: string | null;
}

export interface SceneNode {
  id: string;
  kind: "module" | "step";
  /** The module it belongs to; a module's own id for a module. */
  module: string;
  box: Box;
  cx: number;
  cy: number;
  /** The mark's diameter. */
  d: number;
  label: string;
  /** For a topic; a module has none. */
  state?: TopicState;
  /** In a module the learner cannot open yet. */
  locked: boolean;
  ordinal?: number;
  href?: string;
  pop?: ScenePop;
}

export interface SceneChip {
  moduleId: string;
  x: number;
  y: number;
  locked: boolean;
  num: string;
  detail: string;
}

export interface Scene {
  /** Everything drawn, in world coordinates. */
  bounds: Box;
  /** Where the camera may go. */
  world: Box;
  terrain: Box;
  /** What the paths are drawn in. */
  frame: Box;
  panels: { box: Box; locked: boolean }[];
  tracks: string[];
  lockedTracks: string[];
  travelled: string[];
  chevrons: { x: number; y: number; angle: number }[];
  origin: { x: number; y: number };
  root: Box & { cx: number; cy: number };
  nodes: SceneNode[];
  chips: SceneChip[];
  modules: { id: string; box: Box }[];
  /** The topic the learner is on; null once the route is finished. */
  current: string | null;
  /** What the card over the map says about it. */
  carryOn: { eyebrow: string; title: string; href: string } | null;
}

export const inflate = (box: Box, by: number): Box => ({
  x: box.x - by,
  y: box.y - by,
  w: box.w + 2 * by,
  h: box.h + 2 * by,
});
