import { describe, expect, it } from "vitest";
import { withLocale } from "../app/storefront/words";

describe("changing one language of a text", () => {
  it("keeps what the text says in the others", () => {
    expect(withLocale({ es: "Guitarra", en: "Guitar" }, "es", "Guitarra desde cero")).toEqual({
      es: "Guitarra desde cero",
      en: "Guitar",
    });
  });

  it("takes only that language out when it is emptied", () => {
    expect(withLocale({ es: "Hola", pt: "Olá" }, "es", "")).toEqual({ pt: "Olá" });
  });

  it("is nothing once no language is left", () => {
    expect(withLocale({ es: "Hola" }, "es", "")).toBeNull();
    expect(withLocale(null, "es", "")).toBeNull();
  });

  it("starts a text that was not there", () => {
    expect(withLocale(undefined, "fr", "Bonjour")).toEqual({ fr: "Bonjour" });
  });
});
