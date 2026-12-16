import type { RouteConfigEntry } from "@react-router/dev/routes";
import { matchRoutes, type RouteObject } from "react-router";
import { describe, expect, it } from "vitest";
import { learnAddressOf } from "../app/enrollment-at.server";
import routes from "../app/routes";
import { internalPathOf, withoutPlatformSpace } from "../workers/addresses";

// A route's public addresses (Platform STEP 25), and what renders each.

describe("a platform route spelled with its space", () => {
  it("moves to its own name, its map and topics too, and nothing else moves", () => {
    expect(withoutPlatformSpace("/es/rutas/english-unlimited/ingles-desde-cero")).toBe(
      "/es/rutas/ingles-desde-cero",
    );
    expect(withoutPlatformSpace("/es/rutas/english-unlimited/ingles-desde-cero/aprender/3")).toBe(
      "/es/rutas/ingles-desde-cero/aprender/3",
    );
    for (const path of [
      "/es/rutas/ingles-desde-cero",
      "/es/rutas/julio/fracciones",
      "/es/routes/english-unlimited/ingles-desde-cero",
      "/es/rutas/otro-espacio/ingles-desde-cero",
    ]) {
      expect(withoutPlatformSpace(path)).toBeNull();
    }
  });
});

describe("a public address", () => {
  it("names a route of the platform's own without its space", () => {
    expect(internalPathOf("/es/rutas/ingles-desde-cero")).toBe(
      "/_creador/es/english-unlimited/ingles-desde-cero",
    );
  });

  it("names a creator's page and route under the creator", () => {
    expect(internalPathOf("/es/rutas/julio")).toBe("/_creador/es/julio");
    expect(internalPathOf("/pt/rotas/julio/fracoes")).toBe("/_creador/pt/julio/fracoes");
  });

  it("is not one of these when the words, the language or the parts are wrong", () => {
    for (const path of [
      "/es/routes/julio",
      "/xx/rutas/julio",
      "/es/rutas/Julio",
      "/es/rutas/julio/fracciones/learn",
      "/es/rutas/ingles-desde-cero/aprender",
      "/pt/rotas/julio/fracoes/aprender/2",
      "/es/rutas/julio/fracciones/aprender/0",
      "/es/rutas/julio/fracciones/aprender/1/2",
      "/es/rutas/../admin",
      "/es/mis-rutas",
    ]) {
      expect(internalPathOf(path)).toBeNull();
    }
  });
});

// The map and topics hydrate, so the browser's router must match the address the server rendered:
// a rewrite there showed "this page does not exist" on every map and topic.
const objectsOf = (entries: RouteConfigEntry[]): RouteObject[] =>
  entries.map(({ id, path, index, children }) =>
    index ? { id, path, index: true } : { id, path, children: children && objectsOf(children) },
  );

describe("a route's map and topics", () => {
  const idAt = (path: string) => matchRoutes(objectsOf(routes), path)?.at(-1)?.route.id;

  it("are declared at their public address, in every language", () => {
    expect(idAt("/es/rutas/ingles-desde-cero/aprender")).toBe("mapa-rutas");
    expect(idAt("/es/rutas/ingles-desde-cero/aprender/3")).toBe("tema-rutas");
    expect(idAt("/es/rutas/julio/fracciones/aprender")).toBe("mapa-creador-rutas");
    expect(idAt("/pt/rotas/julio/fracoes/aprender/2")).toBe("tema-creador-rotas");
    expect(idAt("/en/routes/julio/fractions/learn")).toBe("mapa-creador-routes");
    expect(idAt("/fr/parcours/julio/fractions/apprendre/1")).toBe("tema-creador-parcours");
    expect(idAt("/it/percorsi/julio/frazioni/impara")).toBe("mapa-creador-percorsi");
  });

  it("name a platform route without its space, and move every other spelling to it", () => {
    expect(learnAddressOf({ lang: "es", route: "ingles-desde-cero" }, 3)?.canonical).toBe(
      "/es/rutas/ingles-desde-cero/aprender/3",
    );
    expect(
      learnAddressOf({ lang: "es", space: "english-unlimited", route: "ingles-desde-cero" })
        ?.canonical,
    ).toBe("/es/rutas/ingles-desde-cero/aprender");
    expect(learnAddressOf({ lang: "en", space: "julio", route: "fracciones" })?.canonical).toBe(
      "/en/routes/julio/fracciones/learn",
    );
  });

  it("name nothing without a language or the route's space", () => {
    expect(learnAddressOf({ lang: "xx", route: "ingles-desde-cero" })).toBeNull();
    expect(learnAddressOf({ lang: "es", route: "fracciones" })).toBeNull();
  });
});
