import type { Card, MapView } from "./journey-types";
import type { SceneNode } from "./scene";

// The card over a topic: which module and step it is, its title, where the learner stands with
// it and the way in. It opens on hover and keyboard focus, and on touch a tap opens it and its
// link goes. It sits above the mark, below it when there is no room, inside the screen.

const ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const GAP = 14;

export class MapPopover implements Card {
  node: SceneNode | null = null;
  element: HTMLElement | null = null;

  constructor(
    private readonly map: Pick<MapView, "node" | "camera" | "viewport">,
    readonly box: HTMLElement,
  ) {}

  show(element: HTMLElement, { touch = false } = {}) {
    const node = this.map.node(element.dataset.nodeId);
    const pop = node?.pop;
    if (!(node && pop)) {
      return;
    }
    const part = (className: string, text: string, tag = "div") => {
      const each = document.createElement(tag);
      each.className = className;
      each.textContent = text;
      return each;
    };
    const meta = part("jm-pop__meta", "");
    meta.appendChild(part("", pop.status, "b"));
    const act = part("jm-pop__act", pop.action, pop.href ? "a" : "div");
    if (pop.href) {
      act.setAttribute("href", pop.href);
      act.tabIndex = -1;
      act.insertAdjacentHTML("beforeend", ARROW);
    }
    this.box.replaceChildren(
      part("jm-pop__eyebrow", pop.eyebrow),
      part("jm-pop__title", pop.title),
      meta,
      act,
    );
    this.box.classList.toggle("jm-pop--touch", touch);
    this.box.setAttribute("aria-hidden", "false");
    this.element?.classList.remove("jm-node--hot");
    this.element?.removeAttribute("aria-describedby");
    element.classList.add("jm-node--hot");
    element.setAttribute("aria-describedby", this.box.id);
    this.node = node;
    this.element = element;
    this.follow();
    this.box.classList.add("jm-pop--show");
  }

  hide() {
    this.box.classList.remove("jm-pop--show", "jm-pop--touch");
    this.box.setAttribute("aria-hidden", "true");
    this.element?.classList.remove("jm-node--hot");
    this.element?.removeAttribute("aria-describedby");
    this.node = null;
    this.element = null;
  }

  /** Where the card goes for where its mark is on screen now. */
  follow() {
    const node = this.node;
    if (!node) {
      return;
    }
    const { x, y, k } = this.map.camera;
    const vp = this.map.viewport.getBoundingClientRect();
    const markX = vp.left + node.cx * k + x;
    const markTop = vp.top + (node.cy - node.d / 2) * k + y;
    const markBottom = vp.top + (node.box.y + node.box.h) * k + y;
    const { offsetWidth: w, offsetHeight: h } = this.box;
    const bar = document.getElementById("journey-topbar");
    const ceiling = bar ? bar.getBoundingClientRect().bottom : vp.top;
    const below = markTop - h - GAP < ceiling + 4;
    const left = Math.max(vp.left + w / 2 + 8, Math.min(vp.right - w / 2 - 8, markX));
    this.box.classList.toggle("jm-pop--below", below);
    this.box.style.left = `${left}px`;
    this.box.style.top = `${below ? markBottom + GAP : markTop - h - GAP}px`;
    // Pushed in from an edge, the card's point still points at the mark.
    const arrow = Math.max(-(w / 2 - 16), Math.min(w / 2 - 16, markX - left));
    this.box.style.setProperty("--jm-arrow", `${arrow}px`);
  }
}
