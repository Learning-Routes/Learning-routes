import {
  type Camera,
  centerOn,
  clampCamera,
  clampScale,
  ensureVisible,
  fitCamera,
  leashRange,
  type Rect,
  revealTitle,
  safeRect,
  zoomAbout,
} from "@learning-routes/route-map/camera";
import type { Box } from "@learning-routes/route-map/layout-model";
import { attachInput } from "./journey-input";
import { drawTerrain, placeMarks } from "./journey-place";
import { MapPopover } from "./journey-pop";
import type { MapView } from "./journey-types";
import { inflate, LABEL_PX, MIN_LABEL_PX, PANEL_PAD, type Scene, type SceneNode } from "./scene";

// The map alive: it places the marks the server rendered, and moves a camera over them. The page
// does not scroll; the camera does, never past the drawing (the leash), never so far out that a
// label is under 12 px, and it opens on where the learner is with the route's name in view.

const ZOOM_STEP = 1.2;
const ENTRANCE_MS = 2600;
const SETTLE_MS = 460;

export class JourneyMap implements MapView {
  readonly viewport: HTMLElement;
  readonly pop: MapPopover;
  camera: Camera = { x: 0, y: 0, k: 1 };
  private readonly world: HTMLElement;
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly nodes: Map<string, SceneNode>;
  private zoomRange = { min: 1, max: 2 };
  private lastSafe: Rect | null = null;
  private moved = false;
  private readonly timers: number[] = [];
  private readonly ends: (() => void)[] = [];

  constructor(
    readonly frame: HTMLElement,
    readonly scene: Scene,
  ) {
    this.viewport = frame.querySelector(".jm-viewport") as HTMLElement;
    this.world = frame.querySelector(".jm-world") as HTMLElement;
    this.nodes = new Map(scene.nodes.map((node) => [node.id, node]));
    this.pop = new MapPopover(this, frame.querySelector(".jm-pop") as HTMLElement);
    placeMarks(frame, scene);
    void drawTerrain(frame, scene.terrain);
    frame.classList.add("is-live");
    const safe = this.safe();
    this.updateRange(safe);
    this.camera = this.opening(safe);
    this.apply(false);
    this.enter();
    this.ends.push(attachInput(this), this.watchControls(), this.watchSize());
  }

  end() {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    for (const end of this.ends) {
      end();
    }
    this.pop.hide();
    this.frame.classList.remove("is-live");
  }

  node(id: string | undefined): SceneNode | undefined {
    return id ? this.nodes.get(id) : undefined;
  }

  /** Back to the opening view: fitted, where the learner is in the middle. */
  fit() {
    const safe = this.safe();
    this.updateRange(safe);
    this.move(this.opening(safe), true);
  }

  zoomIn() {
    this.zoomCentre(ZOOM_STEP);
  }

  zoomOut() {
    this.zoomCentre(1 / ZOOM_STEP);
  }

  /** The topic the learner is on, in the middle, never smaller than drawn. */
  locate() {
    const here = this.node(this.scene.current ?? undefined);
    if (here) {
      this.move(
        centerOn({ x: here.cx, y: here.cy }, this.safe(), Math.max(this.camera.k, 1)),
        true,
      );
    }
  }

  focusModule(id: string) {
    const module = this.scene.modules.find((each) => each.id === id);
    if (module) {
      const range = { padding: 32, min: this.zoomRange.min, max: 1 };
      this.move(fitCamera(inflate(module.box, PANEL_PAD), this.safe(), range), true);
    }
  }

  centreOn(point: { x: number; y: number }, atLeast: number) {
    this.move(centerOn(point, this.safe(), Math.max(this.camera.k, atLeast)), true);
  }

  zoomAt(point: { x: number; y: number }, factor: number, animate: boolean) {
    this.move(zoomAbout(this.camera, point, factor, this.zoomRange), animate);
  }

  pan(dx: number, dy: number, animate: boolean) {
    this.move({ ...this.camera, x: this.camera.x + dx, y: this.camera.y + dy }, animate);
  }

  bringIntoView(box: Box) {
    this.move(ensureVisible(this.camera, box, this.safe(), 24), true);
  }

  /** Every move passes the leash: zoom inside its range, the drawing covering the screen. */
  move(camera: Camera, animate: boolean) {
    this.moved = true;
    const k = clampScale(camera.k, this.zoomRange);
    const safe = this.lastSafe ?? this.safe();
    const centre = { x: safe.left + safe.width / 2, y: safe.top + safe.height / 2 };
    const scaled =
      k === camera.k ? camera : zoomAbout(camera, centre, k / camera.k, this.zoomRange);
    this.camera = clampCamera(scaled, this.scene.world, safe);
    this.apply(animate);
  }

  /** Where the viewport is, less what the top bar and the overlays cover. */
  safe(): Rect {
    const vp = this.viewport.getBoundingClientRect();
    const covers = [...document.querySelectorAll("#journey-topbar, [data-journey-overlay]")].map(
      (element) => {
        const r = element.getBoundingClientRect();
        return { left: r.left - vp.left, top: r.top - vp.top, width: r.width, height: r.height };
      },
    );
    this.lastSafe = safeRect({ left: 0, top: 0, width: vp.width, height: vp.height }, covers);
    return this.lastSafe;
  }

  /** A box in world coordinates, from where an element is on screen now. */
  boxOf(element: Element): Box {
    const r = element.getBoundingClientRect();
    const vp = this.viewport.getBoundingClientRect();
    const { x, y, k } = this.camera;
    return {
      x: (r.left - vp.left - x) / k,
      y: (r.top - vp.top - y) / k,
      w: r.width / k,
      h: r.height / k,
    };
  }

  /** The opening: fitted to the width, the learner's place in the middle, the name in view. */
  private opening(safe: Rect): Camera {
    const root = this.scene.root;
    const here = this.node(this.scene.current ?? undefined);
    const at = here ?? root;
    const centred = clampCamera(
      centerOn({ x: at.cx, y: at.cy }, safe, this.zoomRange.min),
      this.scene.world,
      safe,
    );
    return here
      ? clampCamera(revealTitle(centred, root, here.box, safe), this.scene.world, safe)
      : centred;
  }

  /** From fitted to twice that; the viewport sets it, so every resize works it out again. */
  private updateRange(safe: Rect) {
    this.zoomRange = leashRange(this.scene.world, safe, {
      floor: MIN_LABEL_PX / LABEL_PX,
      ceiling: 1,
    });
  }

  private zoomCentre(factor: number) {
    const s = this.safe();
    this.zoomAt({ x: s.left + s.width / 2, y: s.top + s.height / 2 }, factor, true);
  }

  private apply(animate: boolean) {
    const { x, y, k } = this.camera;
    const glide = animate && !this.reduced.matches;
    this.world.classList.toggle("jm-world--animate", glide);
    this.world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    // The popover follows its mark once the camera has settled.
    this.later(() => this.pop.follow(), glide ? SETTLE_MS : 0);
  }

  private later(run: () => void, ms: number) {
    this.timers.push(window.setTimeout(run, ms));
  }

  private onResize() {
    const old = this.lastSafe;
    if (!old) {
      return;
    }
    const looking = {
      x: (old.left + old.width / 2 - this.camera.x) / this.camera.k,
      y: (old.top + old.height / 2 - this.camera.y) / this.camera.k,
    };
    const safe = this.safe();
    this.updateRange(safe);
    const k = clampScale(this.camera.k, this.zoomRange);
    this.camera = clampCamera(centerOn(looking, safe, k), this.scene.world, safe);
    // Until the learner moves the map, where they are stays in view; after, what they chose does.
    const here = this.node(this.scene.current ?? undefined);
    if (!this.moved && here) {
      this.camera = clampCamera(
        ensureVisible(this.camera, here.box, safe, 24),
        this.scene.world,
        safe,
      );
    }
    this.apply(false);
  }

  /** The line drawn in and the marks fading up, once per visit. */
  private enter() {
    if (this.reduced.matches) {
      return;
    }
    this.world.classList.add("jm-world--enter");
    this.later(() => this.world.classList.remove("jm-world--enter"), ENTRANCE_MS);
  }

  private watchControls() {
    const actions: Record<string, () => void> = {
      fit: () => this.fit(),
      zoomIn: () => this.zoomIn(),
      zoomOut: () => this.zoomOut(),
      locate: () => this.locate(),
    };
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-map-action]");
      const run = button ? actions[button.dataset.mapAction ?? ""] : undefined;
      run?.();
    };
    this.frame.addEventListener("click", onClick);
    return () => this.frame.removeEventListener("click", onClick);
  }

  private watchSize() {
    const observer = new ResizeObserver(() => this.onResize());
    observer.observe(this.viewport);
    return () => observer.disconnect();
  }
}
