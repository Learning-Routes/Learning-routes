import { describe, expect, it } from "vitest";
import { internalPathOf } from "../workers/addresses";

// A route's public addresses (Platform STEP 25), and what renders each.

describe("a public address", () => {
  it("names a route of the platform's own without its space", () => {
    expect(internalPathOf("/es/rutas/ingles-desde-cero")).toBe(
      "/_creador/english-unlimited/ingles-desde-cero",
    );
    expect(internalPathOf("/es/rutas/ingles-desde-cero/aprender")).toBe(
      "/_aprender/es/english-unlimited/ingles-desde-cero",
    );
  });

  it("names a creator's page and route under the creator", () => {
    expect(internalPathOf("/es/rutas/julio")).toBe("/_creador/julio");
    expect(internalPathOf("/pt/rotas/julio/fracoes/aprender/2")).toBe(
      "/_aprender/pt/julio/fracoes/2",
    );
  });

  it("is not one of these when the words, the language or the parts are wrong", () => {
    for (const path of [
      "/es/routes/julio",
      "/xx/rutas/julio",
      "/es/rutas/Julio",
      "/es/rutas/julio/fracciones/learn",
      "/es/rutas/julio/fracciones/aprender/0",
      "/es/rutas/julio/fracciones/aprender/1/2",
      "/es/rutas/../admin",
      "/es/mis-rutas",
    ]) {
      expect(internalPathOf(path)).toBeNull();
    }
  });
});
