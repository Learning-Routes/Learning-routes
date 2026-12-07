import type { Camera } from "@learning-routes/route-map/camera";
import { keysFor, type MapView, middle, type Point, topicOf } from "./journey-types";

// How the map is moved: drag, two-finger pinch, Ctrl/⌘ with the wheel (a plain wheel is left to
// the page), arrows and + − 0 from the keyboard, I for where I am. A drag that starts on a topic
// does not open it; on touch a tap opens the topic's card and the card's link goes.

const DRAG_THRESHOLD = 4;
const HOVER_OPEN_MS = 90;
const HOVER_CLOSE_MS = 120;

type Listener = [EventTarget, string, EventListener, AddEventListenerOptions?];

class MapInput {
  private readonly vp: HTMLElement;
  private readonly pointers = new Map<number, Point>();
  private dragged = false;
  private lastPointer: string | null = null;
  private start: { point: Point; camera: Camera };
  private pinch: { dist: number; mid: Point; camera: Camera } | null = null;
  private hover = 0;
  private readonly keys: Record<string, () => void>;

  constructor(private readonly map: MapView) {
    this.vp = map.viewport;
    this.start = { point: { x: 0, y: 0 }, camera: map.camera };
    this.keys = keysFor(map);
  }

  listeners(): Listener[] {
    const vp = this.vp;
    const on = (fn: (event: never) => void) => fn.bind(this) as EventListener;
    return [
      [vp, "pointerdown", on(this.down)],
      [vp, "pointermove", on(this.drag)],
      [vp, "pointerup", on(this.up)],
      [vp, "pointercancel", on(this.up)],
      [vp, "click", on(this.clickFirst), { capture: true }],
      [vp, "click", on(this.click)],
      [vp, "dblclick", on(this.doubleClick)],
      [vp, "pointerover", on(this.over)],
      [vp, "pointerout", on(this.out)],
      [vp, "wheel", on(this.wheel), { passive: false }],
      [vp, "keydown", on(this.key)],
      [vp, "focusin", on(this.focusIn)],
      [vp, "focusout", on(this.focusOut)],
      [this.map.pop.box, "pointerenter", on(this.popEnter)],
      [this.map.pop.box, "pointerleave", on(this.popLeave)],
      [document, "keydown", on(this.pageKey)],
    ];
  }

  stop() {
    clearTimeout(this.hover);
  }

  private local(event: PointerEvent | MouseEvent): Point {
    const r = this.vp.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  private soon(run: () => void, ms: number) {
    clearTimeout(this.hover);
    this.hover = window.setTimeout(run, ms);
  }

  private down(event: PointerEvent) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    this.lastPointer = event.pointerType;
    this.pointers.set(event.pointerId, this.local(event));
    this.dragged = false;
    this.start = { point: this.local(event), camera: { ...this.map.camera } };
    const [a, b] = [...this.pointers.values()];
    if (a && b) {
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinch = { dist, mid: middle(a, b), camera: { ...this.map.camera } };
    }
  }

  private pinchTo(a: Point, b: Point) {
    const pinch = this.pinch;
    if (!pinch) {
      return;
    }
    this.dragged = true;
    this.map.pop.hide();
    this.map.camera = pinch.camera;
    this.map.zoomAt(pinch.mid, Math.hypot(a.x - b.x, a.y - b.y) / pinch.dist, false);
    const mid = middle(a, b);
    this.map.pan(mid.x - pinch.mid.x, mid.y - pinch.mid.y, false);
  }

  private drag(event: PointerEvent) {
    if (!this.pointers.has(event.pointerId)) {
      return;
    }
    const p = this.local(event);
    this.pointers.set(event.pointerId, p);
    const [a, b] = [...this.pointers.values()];
    if (a && b) {
      this.pinchTo(a, b);
      return;
    }
    const dx = p.x - this.start.point.x;
    const dy = p.y - this.start.point.y;
    if (!this.dragged && Math.hypot(dx, dy) < DRAG_THRESHOLD) {
      return;
    }
    if (!this.dragged) {
      this.dragged = true;
      this.map.pop.hide();
      this.vp.classList.add("jm-viewport--dragging");
      this.vp.setPointerCapture(event.pointerId);
    }
    const wanted = { x: this.start.camera.x + dx, y: this.start.camera.y + dy };
    this.map.move({ ...this.start.camera, ...wanted }, false);
    // Held at the leash: start again from here, so turning back moves the map at once.
    if (this.map.camera.x !== wanted.x || this.map.camera.y !== wanted.y) {
      this.start = { point: p, camera: { ...this.map.camera } };
    }
  }

  private up(event: PointerEvent) {
    this.pointers.delete(event.pointerId);
    this.vp.classList.remove("jm-viewport--dragging");
    if (this.pointers.size < 2) {
      this.pinch = null;
    }
    const [rest] = [...this.pointers.values()];
    if (rest) {
      this.start = { point: rest, camera: { ...this.map.camera } };
    }
  }

  private clickFirst(event: MouseEvent) {
    if (this.dragged) {
      event.preventDefault();
      event.stopPropagation();
      this.dragged = false;
      return;
    }
    // A detail of 0 is the keyboard: it goes. A tap opens the card first.
    const topic = this.lastPointer === "touch" && event.detail !== 0 ? topicOf(event.target) : null;
    if (!topic) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (this.map.pop.element === topic) {
      this.map.pop.hide();
    } else {
      this.map.pop.show(topic, { touch: true });
    }
  }

  private click(event: MouseEvent) {
    const target = (event.target as Element).closest<HTMLElement>(".jm-chip, .jm-node--module");
    const id = target?.dataset.moduleNodeId ?? target?.dataset.nodeId;
    if (id) {
      this.map.focusModule(id);
    }
  }

  /** On a mark, it comes to the middle; on the open ground, the map comes closer there. */
  private doubleClick(event: MouseEvent) {
    const target = event.target as Element;
    if (target.closest(".jm-chip")) {
      return;
    }
    const element = target.closest<HTMLElement>(".jm-node[data-node-id]");
    const node = this.map.node(element?.dataset.nodeId);
    if (node) {
      this.map.centreOn({ x: node.cx, y: node.cy }, 1.2);
    } else {
      this.map.zoomAt(this.local(event), 1.6, true);
    }
  }

  private over(event: PointerEvent) {
    // No hover while pressing or dragging: the drag closed it.
    const topic =
      event.pointerType === "touch" || this.pointers.size > 0 ? null : topicOf(event.target);
    if (!topic) {
      return;
    }
    if (this.map.pop.element === topic) {
      clearTimeout(this.hover);
    } else {
      this.soon(() => this.map.pop.show(topic), HOVER_OPEN_MS);
    }
  }

  private out(event: PointerEvent) {
    const topic = event.pointerType === "touch" ? null : topicOf(event.target);
    const to = event.relatedTarget as Node | null;
    if (!topic || topic.contains(to) || this.map.pop.box.contains(to)) {
      return;
    }
    clearTimeout(this.hover);
    // Keyboard focus keeps the card open; a link a mouse press happened to focus does not.
    if (!topic.matches(":focus-visible")) {
      this.soon(() => this.map.pop.hide(), HOVER_CLOSE_MS);
    }
  }

  /** The card is outside the map: a mouse on its way to the link keeps it open. */
  private popEnter(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      clearTimeout(this.hover);
    }
  }

  private popLeave(event: PointerEvent) {
    const back = this.map.pop.element?.contains(event.relatedTarget as Node | null);
    if (event.pointerType !== "touch" && this.map.pop.node && !back) {
      this.soon(() => this.map.pop.hide(), HOVER_CLOSE_MS);
    }
  }

  private wheel(event: WheelEvent) {
    if (!(event.ctrlKey || event.metaKey)) {
      return;
    }
    event.preventDefault();
    const unit = [1, 16, this.vp.clientHeight][event.deltaMode] ?? 1;
    this.map.zoomAt(this.local(event), Math.exp(-event.deltaY * unit * 0.01), false);
  }

  private key(event: KeyboardEvent) {
    // With Ctrl, ⌘ or Alt it is the browser's: page zoom and history stay with it.
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    let run = event.target === this.vp ? this.keys[event.key] : undefined;
    if (event.key === "Escape" && this.map.pop.node) {
      run = () => this.map.pop.hide();
    } else if (event.key === "i" || event.key === "I") {
      run = () => this.map.locate();
    }
    if (run) {
      run();
      event.preventDefault();
    }
  }

  private pageKey(event: KeyboardEvent) {
    this.lastPointer = null;
    if (event.key === "Escape" && this.map.pop.node && !this.vp.contains(event.target as Node)) {
      this.map.pop.hide();
    }
  }

  /** A mark tabbed to off screen comes into view, and a topic shows its card. A press focuses
   *  its link before the click: that focus is the pointer's, not the keyboard's. */
  private focusIn(event: FocusEvent) {
    const element = (event.target as Element).closest<HTMLElement>(".jm-node, .jm-chip");
    if (!element || this.pointers.size > 0) {
      return;
    }
    const node = this.map.node(element.dataset.nodeId);
    this.map.bringIntoView(node ? node.box : this.map.boxOf(element));
    const topic = topicOf(element);
    if (topic) {
      clearTimeout(this.hover);
      this.map.pop.show(topic);
    }
  }

  private focusOut(event: FocusEvent) {
    if (!topicOf(event.target)) {
      return;
    }
    this.soon(() => {
      if (document.activeElement !== this.map.pop.element) {
        this.map.pop.hide();
      }
    }, HOVER_CLOSE_MS);
  }
}

/** Listens for every way of moving the map; what it returns stops listening. */
export function attachInput(map: MapView): () => void {
  const input = new MapInput(map);
  const listeners = input.listeners();
  for (const [target, type, listener, options] of listeners) {
    target.addEventListener(type, listener, options);
  }
  return () => {
    input.stop();
    for (const [target, type, listener, options] of listeners) {
      target.removeEventListener(type, listener, options);
    }
  };
}
