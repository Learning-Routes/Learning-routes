import { LOCALES } from "@learning-routes/core/locales";
import { describe, expect, it } from "vitest";
import { localeOfCountry, visitorLocale } from "../app/visitor-locale.server";

describe("a visitor's language", () => {
  it("is the one their browser asks for, wherever they are", () => {
    expect(visitorLocale("pt-BR,pt;q=0.9", "US")).toBe("pt");
    expect(visitorLocale("es-MX", "JP")).toBe("es");
  });

  it("is their country's when the browser names none of ours", () => {
    expect(visitorLocale("de-DE,de;q=0.9", "MX")).toBe("es");
    expect(visitorLocale(null, "BR")).toBe("pt");
    expect(visitorLocale("", "fr")).toBe("fr");
    expect(visitorLocale("ja", "IT")).toBe("it");
  });

  it("is English in a country where none of ours is the common one", () => {
    expect(visitorLocale("de", "DE")).toBe("en");
    expect(localeOfCountry("US")).toBe("en");
  });

  it("is the site's own when nothing is known", () => {
    expect(visitorLocale(null, null)).toBe(LOCALES[0]);
    expect(visitorLocale("zh", undefined)).toBe(LOCALES[0]);
  });

  it("gives every language but English a country", () => {
    const reached = new Set(["ES", "BR", "FR", "IT"].map(localeOfCountry));
    expect([...reached, "en"].sort()).toEqual([...LOCALES].sort());
  });
});
