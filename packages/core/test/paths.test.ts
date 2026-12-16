import { describe, expect, it } from "vitest";
import { LOCALES } from "../src/locales";
import { isPathWord, PATH_WORDS, paths } from "../src/paths";

const own = { creator: null, route: "ingles-desde-cero" };
const julio = { creator: "julio", route: "fracciones" };

const WORD = /^[a-z]+(-[a-z]+)*$/;

describe("addresses", () => {
  it("name a route of Learning Routes' own without a creator, a creator's with one", () => {
    expect(paths.route("es", own)).toBe("/es/rutas/ingles-desde-cero");
    expect(paths.route("es", julio)).toBe("/es/rutas/julio/fracciones");
    expect(paths.creator("es", "julio")).toBe("/es/rutas/julio");
  });

  it("put the map and a topic under the route, in the page's language", () => {
    expect(paths.map("es", own)).toBe("/es/rutas/ingles-desde-cero/aprender");
    expect(paths.topic("es", own, 3)).toBe("/es/rutas/ingles-desde-cero/aprender/3");
    expect(paths.topic("en", julio, 1)).toBe("/en/routes/julio/fracciones/learn/1");
    expect(paths.signIn("en")).toBe("/en/sign-in");
    expect(paths.myRoutes("pt")).toBe("/pt/minhas-rotas");
  });

  it("have words for every language, each a plain lowercase slug", () => {
    for (const lang of LOCALES) {
      for (const word of Object.values(PATH_WORDS[lang])) {
        expect(word).toMatch(WORD);
      }
    }
  });

  it("keep a route's slug from being one of the words that follow it", () => {
    expect(isPathWord("aprender")).toBe(true);
    expect(isPathWord("Learn")).toBe(true);
    expect(isPathWord("ingles-desde-cero")).toBe(false);
  });
});
