// The ground's contour lines: decoration, worked out in the browser after the map is already
// usable, so neither the page nor its data carries them.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const TERRAIN_PAD = 320;

export async function drawTerrain(world: SVGSVGElement, bounds: Box) {
  const layer = world.querySelector(".rm-terrain");
  if (!layer || layer.childElementCount > 0) {
    return;
  }
  const { contours } = await import("@learning-routes/route-map/terrain");
  const rect = {
    x: bounds.x - TERRAIN_PAD,
    y: bounds.y - TERRAIN_PAD,
    w: bounds.w + 2 * TERRAIN_PAD,
    h: bounds.h + 2 * TERRAIN_PAD,
  };
  for (const d of contours(rect, { cell: 26 })) {
    if (d) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      layer.appendChild(path);
    }
  }
}
