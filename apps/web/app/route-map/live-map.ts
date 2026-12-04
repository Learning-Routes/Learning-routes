// What makes a drawn map a place to move around in: drag to pan, pinch or Ctrl+wheel to zoom,
// the wheel alone to travel, arrows and + − 0 from the keyboard. The camera is the drawing's
// viewBox, so text stays sharp at every scale. Nothing here runs on the server.

import { type Box, drawTerrain } from "./terrain-layer";

type Point = { x: number; y: number };
type Camera = { cx: number; cy: number; k: number };

export interface MapControls {
  zoomIn(): void;
  zoomOut(): void;
  fit(): void;
  whereIAm(): void;
}

const MOST_ZOOM = 2;
const DRAG_STARTS_PX = 4;
const KEY_PAN_PX = 80;
const STEP = 1.35;
const GLIDE_MS = 260;
/** Below this width the map opens closer than whole, so its names can be read. */
const READABLE_WIDTH = 520;
/** The least scale at which the map may open showing its whole width. */
const WIDE_ENOUGH = 0.72;
/** How far from the view's right edge the learner's place may sit when the map opens from the left. */
const EDGE_ROOM = 72;
const PAN_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A centre kept inside a stretch: a view longer than it centres on it, a shorter one stops at its ends. */
const along = (centre: number, start: number, length: number, seen: number) =>
  seen >= length ? start + length / 2 : clamp(centre, start + seen / 2, start + length - seen / 2);

export class LiveMap implements MapControls {
  private readonly listening = new AbortController();
  private readonly pointers = new Map<number, Point>();
  private readonly watcher: ResizeObserver;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private size: { w: number; h: number };
  private camera: Camera = { cx: 0, cy: 0, k: 1 };
  private dragged = false;
  private gliding = 0;

  constructor(
    private readonly frame: HTMLElement,
    private readonly world: SVGSVGElement,
    private readonly map: { bounds: Box; here: Point | null },
  ) {
    this.size = { w: frame.clientWidth, h: frame.clientHeight };
    this.watcher = new ResizeObserver(() => {
      this.size = { w: frame.clientWidth, h: frame.clientHeight };
      this.show(this.camera);
    });
    this.watcher.observe(frame);
    this.listen();
    frame.classList.add("is-live");
    frame.tabIndex = 0;
    this.size = { w: frame.clientWidth, h: frame.clientHeight };
    this.show(this.opening());
    void drawTerrain(world, map.bounds);
  }

  zoomIn() {
    this.glide(this.zoomAbout(STEP, this.middle()));
  }
  zoomOut() {
    this.glide(this.zoomAbout(1 / STEP, this.middle()));
  }
  fit() {
    const { bounds } = this.map;
    this.glide({ k: this.least(), cx: bounds.x + bounds.w / 2, cy: bounds.y + bounds.h / 2 });
  }
  whereIAm() {
    this.glide(this.opening());
  }

  end() {
    const { bounds } = this.map;
    this.listening.abort();
    this.watcher.disconnect();
    cancelAnimationFrame(this.gliding);
    this.frame.classList.remove("is-live", "is-dragging");
    this.frame.removeAttribute("tabindex");
    this.world.setAttribute("viewBox", `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
  }

  /** The scale at which the whole map shows, never closer than its drawn size. */
  private least() {
    return Math.min(this.size.w / this.map.bounds.w, this.size.h / this.map.bounds.h, 1);
  }

  private held(next: Camera): Camera {
    const { bounds } = this.map;
    const k = clamp(next.k, this.least(), MOST_ZOOM);
    return {
      k,
      cx: along(next.cx, bounds.x, bounds.w, this.size.w / k),
      cy: along(next.cy, bounds.y, bounds.h, this.size.h / k),
    };
  }

  private show(next: Camera) {
    this.camera = this.held(next);
    const w = this.size.w / this.camera.k;
    const h = this.size.h / this.camera.k;
    const { cx, cy } = this.camera;
    this.world.setAttribute("viewBox", `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);
  }

  private glide(to: Camera) {
    cancelAnimationFrame(this.gliding);
    const from = this.camera;
    const goal = this.held(to);
    if (this.still) {
      this.show(goal);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      const eased = 1 - (1 - t) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * eased;
      this.show({ cx: mix(from.cx, goal.cx), cy: mix(from.cy, goal.cy), k: mix(from.k, goal.k) });
      if (t < 1) {
        this.gliding = requestAnimationFrame(step);
      }
    };
    this.gliding = requestAnimationFrame(step);
  }

  /** How far a point of the screen is from the frame's middle. */
  private fromMiddle(at: Point): Point {
    const rect = this.frame.getBoundingClientRect();
    return { x: at.x - rect.left - this.size.w / 2, y: at.y - rect.top - this.size.h / 2 };
  }

  private middle(): Point {
    const rect = this.frame.getBoundingClientRect();
    return { x: rect.left + this.size.w / 2, y: rect.top + this.size.h / 2 };
  }

  /** Zoom by a factor, keeping what is under a point of the screen where it is. */
  private zoomAbout(factor: number, at: Point): Camera {
    const { cx, cy, k: before } = this.camera;
    const k = clamp(before * factor, this.least(), MOST_ZOOM);
    const off = this.fromMiddle(at);
    return {
      k,
      cx: cx + off.x / before - off.x / k,
      cy: cy + off.y / before - off.y / k,
    };
  }

  private opening(): Camera {
    const { bounds, here } = this.map;
    // Whole across when that stays readable; otherwise close enough to read, and the rest is a drag away.
    const across = this.size.w / bounds.w;
    const k =
      across >= WIDE_ENOUGH
        ? Math.min(1, across)
        : clamp(this.size.w / READABLE_WIDTH, this.least(), 1);
    const seen = this.size.w / k;
    const at = here ?? { x: bounds.x, y: bounds.y + this.size.h / k / 2 };
    // From the left edge, where each module's name is, while the learner's place still shows there.
    const fromLeft = at.x <= bounds.x + seen - EDGE_ROOM;
    return { k, cx: fromLeft ? bounds.x + seen / 2 : at.x, cy: at.y };
  }

  private listen() {
    const { frame } = this;
    const on = { signal: this.listening.signal };
    frame.addEventListener("pointerdown", (event) => this.pressed(event), on);
    frame.addEventListener("pointermove", (event) => this.moved(event), on);
    frame.addEventListener("pointerup", (event) => this.released(event), on);
    frame.addEventListener("pointercancel", (event) => this.released(event), on);
    frame.addEventListener("keydown", (event) => this.keyed(event), on);
    frame.addEventListener("focusin", (event) => this.focused(event), on);
    frame.addEventListener("wheel", (event) => this.wheeled(event), { ...on, passive: false });
    // A drag that ends over a topic must not open it.
    frame.addEventListener(
      "click",
      (event) => {
        if (this.dragged) {
          event.preventDefault();
          event.stopPropagation();
          this.dragged = false;
        }
      },
      { ...on, capture: true },
    );
  }

  private pressed(event: PointerEvent) {
    if (event.button !== 0 || (event.target as Element).closest(".rm-tools")) {
      return;
    }
    cancelAnimationFrame(this.gliding);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.dragged = false;
  }

  private moved(event: PointerEvent) {
    const last = this.pointers.get(event.pointerId);
    if (!last) {
      return;
    }
    const now = { x: event.clientX, y: event.clientY };
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      this.pinched(last, now, other);
    } else if (!this.dragTo(event.pointerId, last, now)) {
      return;
    }
    this.pointers.set(event.pointerId, now);
  }

  private pinched(last: Point, now: Point, other: Point) {
    const before = Math.hypot(last.x - other.x, last.y - other.y);
    const after = Math.hypot(now.x - other.x, now.y - other.y);
    const between = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    this.show(this.zoomAbout(after / Math.max(1, before), between));
    this.dragged = true;
  }

  /** Moves the map with the pointer once it has travelled far enough to be a drag. */
  private dragTo(pointerId: number, last: Point, now: Point): boolean {
    if (!this.dragged && Math.hypot(now.x - last.x, now.y - last.y) <= DRAG_STARTS_PX) {
      return false;
    }
    if (!this.dragged) {
      this.dragged = true;
      this.frame.setPointerCapture(pointerId);
      this.frame.classList.add("is-dragging");
    }
    const { cx, cy, k } = this.camera;
    this.show({ k, cx: cx - (now.x - last.x) / k, cy: cy - (now.y - last.y) / k });
    return true;
  }

  private released(event: PointerEvent) {
    this.pointers.delete(event.pointerId);
    this.frame.classList.remove("is-dragging");
  }

  private wheeled(event: WheelEvent) {
    const before = this.camera;
    const { cx, cy, k } = before;
    this.show(
      event.ctrlKey || event.metaKey
        ? this.zoomAbout(Math.exp(-event.deltaY * 0.0022), { x: event.clientX, y: event.clientY })
        : { k, cx: cx + event.deltaX / k, cy: cy + event.deltaY / k },
    );
    const now = this.camera;
    // At the map's edge the wheel belongs to the page again.
    if (now.cx !== before.cx || now.cy !== before.cy || now.k !== before.k) {
      event.preventDefault();
    }
  }

  private keyed(event: KeyboardEvent) {
    const pan = PAN_KEYS[event.key];
    const { cx, cy, k } = this.camera;
    if (pan) {
      this.glide({ k, cx: cx + (pan[0] * KEY_PAN_PX) / k, cy: cy + (pan[1] * KEY_PAN_PX) / k });
    } else if (event.key === "+" || event.key === "=") {
      this.zoomIn();
    } else if (event.key === "-") {
      this.zoomOut();
    } else if (event.key === "0") {
      this.fit();
    } else {
      return;
    }
    event.preventDefault();
  }

  /** Tabbing to a topic out of view brings it in. */
  private focused(event: FocusEvent) {
    const node = (event.target as Element).closest(".rm-node");
    const mark = node?.querySelector("circle.rm-mark");
    if (!mark || !node?.matches(":focus-visible")) {
      return;
    }
    const at = { x: Number(mark.getAttribute("cx")), y: Number(mark.getAttribute("cy")) };
    const { cx, cy, k } = this.camera;
    const reach = { x: this.size.w / k / 2 - 90, y: this.size.h / k / 2 - 70 };
    if (Math.abs(at.x - cx) > reach.x || Math.abs(at.y - cy) > reach.y) {
      this.glide({ k, cx: at.x, cy: at.y });
    }
  }
}
