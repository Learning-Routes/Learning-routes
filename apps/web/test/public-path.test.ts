import { describe, expect, it } from "vitest";
import { publicPathOf } from "../app/public-path";

// The theme's plain post sends the reader back to the address they read, never to the internal
// path the storefront rendered from: that one is refused from outside (Platform STEP 25).

describe("the address a person reads", () => {
  it("comes back from the catalog's and a creator's internal paths", () => {
    expect(publicPathOf("/_catalogo/fr")).toBe("/fr/parcours");
    expect(publicPathOf("/_creador/es/julio")).toBe("/es/rutas/julio");
    expect(publicPathOf("/_creador/pt/julio/fracoes")).toBe("/pt/rotas/julio/fracoes");
  });

  it("names a route of the platform's own without its space", () => {
    expect(publicPathOf("/_creador/es/english-unlimited/ingles-desde-cero")).toBe(
      "/es/rutas/ingles-desde-cero",
    );
  });

  it("leaves every other path as it is", () => {
    for (const path of ["/inicio", "/es/rutas/julio", "/_creador/xx/julio", "/_catalogo/es/x"]) {
      expect(publicPathOf(path)).toBe(path);
    }
  });
});
