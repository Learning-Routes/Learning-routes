import type { PublicRoute } from "@learning-routes/public-read/reads";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LandingStageSection } from "../app/landing/stage";
import { startOf } from "../app/landing/start";

const ENGLISH: PublicRoute = {
  routeId: "0192d3a0-0000-7000-8000-000000000009",
  spaceId: "s9",
  spaceSlug: "english-unlimited",
  slug: "ingles-desde-cero",
  version: 3,
  title: { es: "Inglés desde cero" },
  description: { es: "De tu primer hello a tus primeras conversaciones." },
  sourceLocale: "es",
  access: "open",
  pricing: "paid",
  modules: [],
  moduleCount: 10,
  lessonCount: 40,
  topic: "idiomas",
  level: "inicial",
  priceMinor: null,
  currency: null,
  spaceName: { es: "English Unlimited" },
  spaceBrandColor: null,
  freeModules: 4,
};

describe("the landing's start", () => {
  it("opens on the platform's route when it is taught in the page's language", () => {
    expect(startOf([ENGLISH], "es")).toEqual({
      href: "/es/rutas/ingles-desde-cero",
      title: "Inglés desde cero",
      sale: "Módulos 1 a 4 gratis",
    });
  });

  it("keeps to the catalog where the platform teaches nothing in that language", () => {
    expect(startOf([ENGLISH], "en")).toBeNull();
    expect(startOf([], "es")).toBeNull();
  });

  it("puts the start in the hero, and the catalog when there is none", () => {
    const start = startOf([ENGLISH], "es");
    const withStart = renderToStaticMarkup(<LandingStageSection locale="es" start={start} />);
    expect(withStart).toContain('href="/es/rutas/ingles-desde-cero"');
    expect(withStart).toContain("Empieza gratis");
    expect(withStart).toContain("Módulos 1 a 4 gratis");
    const without = renderToStaticMarkup(<LandingStageSection locale="es" />);
    expect(without).toContain("El primer módulo es gratis.");
    expect(without).not.toContain("Empieza gratis");
  });

  it("draws a still route where the map will stand", () => {
    const html = renderToStaticMarkup(<LandingStageSection locale="es" />);
    expect(html).toContain('class="lp-still" aria-hidden="true"');
  });
});
