import type { Camera } from "@learning-routes/route-map/camera";
import type { Box } from "@learning-routes/route-map/layout-model";
import type { SceneNode } from "./scene";

// What the map's parts see of one another: the camera (journey-map.ts), the card over a topic
// (journey-pop.ts) and the ways of moving it (journey-input.ts).

export type Point = { x: number; y: number };

export interface Card {
  readonly box: HTMLElement;
  node: SceneNode | null;
  element: HTMLElement | null;
  show(element: HTMLElement, options?: { touch?: boolean }): void;
  hide(): void;
}

export interface MapView {
  readonly viewport: HTMLElement;
  readonly pop: Card;
  camera: Camera;
  node(id: string | undefined): SceneNode | undefined;
  move(camera: Camera, animate: boolean): void;
  pan(dx: number, dy: number, animate: boolean): void;
  zoomAt(point: Point, factor: number, animate: boolean): void;
  zoomIn(): void;
  zoomOut(): void;
  fit(): void;
  locate(): void;
  focusModule(id: string): void;
  centreOn(point: Point, atLeast: number): void;
  bringIntoView(box: Box): void;
  boxOf(element: Element): Box;
}

/** Any topic's mark: what opens a card. */
const TOPIC = ".jm-node[data-node-id]:not(.jm-node--module)";

export function topicOf(target: EventTarget | null): HTMLElement | null {
  return (target as Element | null)?.closest?.<HTMLElement>(TOPIC) ?? null;
}

export const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

const KEY_PAN = 60;

/** What each key does to the map once it has focus. */
export function keysFor(map: MapView): Record<string, () => void> {
  return {
    ArrowLeft: () => map.pan(KEY_PAN, 0, true),
    ArrowRight: () => map.pan(-KEY_PAN, 0, true),
    ArrowUp: () => map.pan(0, KEY_PAN, true),
    ArrowDown: () => map.pan(0, -KEY_PAN, true),
    "+": () => map.zoomIn(),
    "=": () => map.zoomIn(),
    "-": () => map.zoomOut(),
    _: () => map.zoomOut(),
    "0": () => map.fit(),
  };
}
