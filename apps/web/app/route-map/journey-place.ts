import type { Box } from "@learning-routes/route-map/layout-model";
import type { Scene } from "./scene";

// Setting the map up: every mark the server rendered put at its place, and the contour lines
// drawn under them once the page is up.

/** Every mark at its place: the server sends where, the page puts them there. */
export function placeMarks(frame: HTMLElement, scene: Scene) {
  const nodes = new Map(scene.nodes.map((node) => [node.id, node]));
  const at = (element: HTMLElement, box: Box) =>
    Object.assign(element.style, {
      left: `${box.x}px`,
      top: `${box.y}px`,
      width: `${box.w}px`,
      height: `${box.h}px`,
    });
  let order = 0;
  for (const element of frame.querySelectorAll<HTMLElement>(".jm-nodes [data-node-id]")) {
    const node = nodes.get(element.dataset.nodeId ?? "");
    at(element, node ? node.box : scene.root);
    if (node) {
      element.style.setProperty("--jm-d", `${node.d}px`);
      element.style.setProperty("--jm-i", String(order++));
    }
  }
  for (const chip of scene.chips) {
    const element = frame.querySelector<HTMLElement>(
      `.jm-chip[data-module-node-id="${chip.moduleId}"]`,
    );
    Object.assign(element?.style ?? {}, { left: `${chip.x}px`, top: `${chip.y}px` });
  }
  const svgAt = (selector: string, box: Box) => {
    const svg = frame.querySelector<SVGSVGElement>(selector);
    Object.assign(svg?.style ?? {}, { left: `${box.x}px`, top: `${box.y}px` });
  };
  svgAt(".jm-edges", scene.frame);
  svgAt(".jm-terrain", scene.terrain);
}

/** The contour lines under the map: worked out here, after the page is up. */
export async function drawTerrain(frame: HTMLElement, rect: Box) {
  const { contours } = await import("@learning-routes/route-map/terrain");
  const svg = frame.querySelector(".jm-terrain");
  if (!svg) {
    return;
  }
  svg.setAttribute("viewBox", `${rect.x} ${rect.y} ${rect.w} ${rect.h}`);
  svg.setAttribute("width", String(rect.w));
  svg.setAttribute("height", String(rect.h));
  for (const d of contours(rect)) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
}
