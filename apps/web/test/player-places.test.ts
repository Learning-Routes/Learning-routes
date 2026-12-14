import { describe, expect, it } from "vitest";
import { placesOf } from "../app/player/player-flow";

// Where the player leaves to, and where it plays another topic: a student's own enrollment, or the
// draft's practice for the one who makes the route.

describe("placesOf", () => {
  it("keeps a student inside their enrollment", () => {
    const places = placesOf({ kind: "enrollment", enrollmentId: "e1" }, 3);
    expect(places.exit).toBe("/mis-rutas/e1?tema=3");
    expect(places.hrefOf(4)).toBe("/mis-rutas/e1/tema/4");
  });

  it("keeps a draft's practice inside the draft, and leaves to its preview", () => {
    const places = placesOf({ kind: "draft", routeId: "r1" }, 2);
    expect(places.exit).toBe("/creador/rutas/r1/vista-previa?tema=2");
    expect(places.hrefOf(5)).toBe("/creador/rutas/r1/practica/5");
  });
});
