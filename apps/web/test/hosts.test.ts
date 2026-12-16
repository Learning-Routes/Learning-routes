import { RESERVED_SLUGS } from "@learning-routes/core/reserved-slugs";
import { describe, expect, it } from "vitest";
import {
  apexOf,
  creatorSlugOf,
  INTERNAL_PREFIX,
  internalRequest,
  isApiPath,
  isAppPathElsewhere,
  movedFromCreatorHost,
} from "../workers/hosts";

// A creator's pages live on their own host (Platform STEP 4 §5): one Worker, so the host
// picks the route. Everything else keeps its path.

const HOSTS = { appOrigin: "https://learningroutes.com", creatorDomain: "learningroutes.com" };

describe("which host belongs to a creator", () => {
  it("takes the one label under the creators' domain", () => {
    expect(creatorSlugOf("mariana.learningroutes.com", HOSTS)).toBe("mariana");
    expect(creatorSlugOf("MARIANA.learningroutes.com", HOSTS)).toBe("mariana");
  });

  it("never takes an address the platform keeps", () => {
    for (const slug of RESERVED_SLUGS) {
      expect(creatorSlugOf(`${slug}.learningroutes.com`, HOSTS), slug).toBeNull();
    }
  });

  it("works with a port, in a local run", () => {
    expect(
      creatorSlugOf("mariana.localhost:4174", {
        appOrigin: "http://localhost:4174",
        creatorDomain: "localhost:4174",
      }),
    ).toBe("mariana");
  });

  it.each([
    "learningroutes.com",
    "app.learningroutes.com",
    "learningroutes.com",
    "www.learningroutes.com",
    "api.learningroutes.com",
    "a.b.learningroutes.com",
    "xlearningroutes.com",
    "mariana.example.com",
  ])("%s is nobody's", (host) => {
    expect(creatorSlugOf(host, HOSTS)).toBeNull();
  });
});

describe("the request a page is rendered from", () => {
  const rewritten = (url: string) => new URL(internalRequest(new Request(url), HOSTS)?.url ?? "");

  it("renders a route's public address from its internal path, keeping the query", () => {
    const own = rewritten("https://learningroutes.com/es/rutas/ingles-desde-cero?x=1");
    expect(own.pathname).toBe("/_creador/es/english-unlimited/ingles-desde-cero");
    expect(own.search).toBe("?x=1");
    expect(rewritten("https://learningroutes.com/en/routes/mariana/guitarra").pathname).toBe(
      "/_creador/en/mariana/guitarra",
    );
    expect(rewritten("https://learningroutes.com/fr/parcours").pathname).toBe("/_catalogo/fr");
  });

  it("leaves every other path as it is, a route's map and topics among them", () => {
    expect(rewritten("https://learningroutes.com/sign-in").pathname).toBe("/sign-in");
    expect(
      rewritten("https://learningroutes.com/es/rutas/ingles-desde-cero/aprender/3").pathname,
    ).toBe("/es/rutas/ingles-desde-cero/aprender/3");
  });

  it("gives nobody the internal paths directly", () => {
    for (const path of [`${INTERNAL_PREFIX}/a`, "/_creador/a", "/_catalogo/es"]) {
      expect(internalRequest(new Request(`https://learningroutes.com${path}`), HOSTS)).toBeNull();
    }
  });

  it("keeps the request's method and headers", () => {
    const request = new Request("https://learningroutes.com/es/rutas/mariana", {
      headers: { "accept-language": "fr" },
    });
    expect(internalRequest(request, HOSTS)?.headers.get("accept-language")).toBe("fr");
  });
});

describe("a creator's old host", () => {
  const moved = (url: string, language = "es") =>
    movedFromCreatorHost(new Request(url, { headers: { "accept-language": language } }), HOSTS);

  it("moves for good to the creator's address on the app's host, in the visitor's language", () => {
    expect(moved("https://mariana.learningroutes.com/guitarra")).toBe(
      "https://learningroutes.com/es/rutas/mariana/guitarra",
    );
    expect(moved("https://mariana.learningroutes.com/", "en")).toBe(
      "https://learningroutes.com/en/routes/mariana",
    );
  });

  it("names a route the platform provides without its space", () => {
    expect(moved("https://english-unlimited.learningroutes.com/ingles-desde-cero")).toBe(
      "https://learningroutes.com/es/rutas/ingles-desde-cero",
    );
  });

  it("keeps serving the creator's colour, and leaves the app's host alone", () => {
    expect(moved("https://mariana.learningroutes.com/_brand/127c76.css")).toBeNull();
    expect(moved("https://learningroutes.com/es")).toBeNull();
  });
});

describe("pages with a session", () => {
  const elsewhere = (url: string) => isAppPathElsewhere(new URL(url), HOSTS);

  it("exist only on the app's host", () => {
    for (const path of [
      "/empezar?ruta=1",
      "/mis-rutas",
      "/mis-rutas/1",
      "/ser-creador",
      "/creador",
      "/invitacion",
      "/admin",
      "/api/a/x",
    ]) {
      expect(elsewhere(`https://mariana.learningroutes.com${path}`), path).toBe(true);
      expect(elsewhere(`https://learningroutes.com${path}`), path).toBe(false);
    }
  });

  it("do not catch a route whose name merely starts the same", () => {
    expect(elsewhere("https://learningroutes.com/administrar")).toBe(false);
  });
});

describe("www", () => {
  const hosts = { creatorDomain: "learningroutes.com" };

  it("goes to the apex, keeping the path and the query", () => {
    const www = new URL("https://www.learningroutes.com/es/explorar?q=a");
    expect(apexOf(www, hosts)).toBe("https://learningroutes.com/es/explorar?q=a");
  });

  it("leaves every other host alone", () => {
    expect(apexOf(new URL("https://learningroutes.com/"), hosts)).toBeNull();
    expect(apexOf(new URL("https://mariana.learningroutes.com/"), hosts)).toBeNull();
  });
});

describe("what the API Worker answers", () => {
  it("is /api/* and Polar's payment events, nothing else", () => {
    const at = (path: string) => isApiPath(new URL(`https://learningroutes.com${path}`));
    expect(at("/api/a/lesson.read")).toBe(true);
    expect(at("/webhooks/polar")).toBe(true);
    expect(at("/webhooks/other")).toBe(false);
    expect(at("/es/rutas")).toBe(false);
  });
});
