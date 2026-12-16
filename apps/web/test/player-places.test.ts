import { describe, expect, it } from "vitest";
import { placesOf } from "../app/player/player-flow";

// Where the player leaves to, and where it plays another topic: a student's own enrollment, or the
// draft's practice for the one who makes the route.

describe("placesOf", () => {
  it("keeps a student on their route's address: the map, and each topic under it", () => {
    const base = "/es/rutas/ingles-desde-cero/aprender";
    const places = placesOf({ kind: "enrollment", enrollmentId: "e1", base }, 3);
    expect(places.exit).toBe(base);
    expect(places.hrefOf(4)).toBe(`${base}/4`);
  });

  it("keeps a draft's practice inside the draft, and leaves to its preview", () => {
    const places = placesOf({ kind: "draft", routeId: "r1" }, 2);
    expect(places.exit).toBe("/creador/rutas/r1/vista-previa?tema=2");
    expect(places.hrefOf(5)).toBe("/creador/rutas/r1/practica/5");
  });
});
