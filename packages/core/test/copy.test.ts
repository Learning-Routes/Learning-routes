import { describe, expect, it } from "vitest";
import { ADMIN_TEXT } from "../src/copy/admin";
import { AGENT_TEXT } from "../src/copy/agent";
import { APP_PAGES_TEXT } from "../src/copy/app-pages";
import { APPLY_TEXT } from "../src/copy/apply";
import { ASSISTANT_TEXT } from "../src/copy/assistant";
import { CATALOG_TEXT } from "../src/copy/catalog";
import { CONNECT_TEXT } from "../src/copy/connect";
import { CREATOR_TEXT } from "../src/copy/creator";
import { HOUSE_ROUTE } from "../src/copy/house-route";
import { LANDING_TEXT } from "../src/copy/landing";
import { CLOSE_TEXT } from "../src/copy/landing-close";
import { STAGE_TEXT } from "../src/copy/landing-stage";
import { LESSON_TEXT } from "../src/copy/lesson";
import { MY_ROUTES_TEXT } from "../src/copy/my-routes";
import { PLAYER_TEXT } from "../src/copy/player";
import { PRACTICE_TEXT } from "../src/copy/practice";
import { PROFILE_TEXT } from "../src/copy/profile";
import { LEVEL_NAMES, TOPIC_NAMES } from "../src/copy/route-facts";
import { ROUTE_MAP_TEXT } from "../src/copy/route-map";
import { SIGN_IN_TEXT } from "../src/copy/sign-in";
import { UI_COPY } from "../src/copy/ui";
import { LOCALES, type LocaleCode } from "../src/locales";

const STEP_OF = /\{n\}.*\{total\}.*\{name\}/;

// Spanish is the source (Platform STEP 3 §5.4): a locale missing a key that Spanish
// has, or leaving one empty, fails here.

function missingKeys(source: unknown, target: unknown, path = ""): string[] {
  if (typeof source === "string") {
    return typeof target === "string" && target.trim().length > 0 ? [] : [path];
  }
  if (source === null || typeof source !== "object") {
    return [];
  }
  return Object.entries(source).flatMap(([key, value]) =>
    missingKeys(value, (target as Record<string, unknown> | undefined)?.[key], `${path}.${key}`),
  );
}

// Words a person no longer reads (FOUNDATIONS §4b). Code and URLs keep their own names.
// "Check your email" stays: the old word is the noun, as in "answer a check".
const OLD_WORDS: Record<LocaleCode, string[]> = {
  es: ["refuerzos?", "comprobaci(?:ón|ones)", "vitrinas?", "estudio", "agentes?"],
  en: [
    "refreshers?",
    "reinforcements?",
    "(?:a|an|the|each|every) check",
    "checks",
    "storefronts?",
    "studios?",
    "agents?",
  ],
  pt: ["reforços?", "verificaç(?:ão|ões)", "vitrines?", "estúdios?", "agentes?"],
  fr: ["renforts?", "vérifications?", "vitrines?", "studios?", "agents?", "déconnectée?"],
  it: ["rinforz[oi]", "verific(?:a|he)", "vetrin[ae]", "studio", "agent[ei]", "uscit[oa]"],
};

function oldWordsIn(value: unknown, locale: LocaleCode): string[] {
  if (typeof value === "string") {
    return OLD_WORDS[locale].flatMap(
      (word) => value.match(new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "giu")) ?? [],
    );
  }
  return value !== null && typeof value === "object"
    ? Object.values(value).flatMap((entry) => oldWordsIn(entry, locale))
    : [];
}

describe("the copy check", () => {
  it("catches a missing key, an empty one and a short list", () => {
    const source = { a: "uno", b: "dos", c: [{ d: "tres" }, { d: "cuatro" }] };
    expect(missingKeys(source, { a: "one", b: " ", c: [{ d: "three" }] })).toEqual([
      ".b",
      ".c.1.d",
    ]);
  });

  it("catches an old word, in any letter case, and leaves longer words and the verb alone", () => {
    expect(oldWordsIn({ a: ["Tu Vitrina", "un refuerzo"], b: "estudiar" }, "es")).toEqual([
      "Vitrina",
      "refuerzo",
    ]);
    expect(oldWordsIn("Answer a check. Check your email.", "en")).toEqual(["a check"]);
    expect(oldWordsIn("Une vérification", "fr")).toEqual(["vérification"]);
  });

  describe.each([
    ["ui", UI_COPY],
    ["player", PLAYER_TEXT],
    ["practice", PRACTICE_TEXT],
    ["sign-in", SIGN_IN_TEXT],
    ["landing", LANDING_TEXT],
    ["landing stage", STAGE_TEXT],
    ["landing close", CLOSE_TEXT],
    ["house route", HOUSE_ROUTE],
    ["catalog", CATALOG_TEXT],
    ["creator", CREATOR_TEXT],
    ["app pages", APP_PAGES_TEXT],
    ["apply", APPLY_TEXT],
    ["route map", ROUTE_MAP_TEXT],
    ["admin", ADMIN_TEXT],
    ["assistant", ASSISTANT_TEXT],
    ["agent", AGENT_TEXT],
    ["topics", TOPIC_NAMES],
    ["levels", LEVEL_NAMES],
  ] as const)("%s", (_name, copy) => {
    it.each(LOCALES.filter((locale) => locale !== "es"))(
      "%s has every key Spanish has",
      (locale) => {
        expect(missingKeys(copy.es, copy[locale])).toEqual([]);
      },
    );
    it.each(LOCALES)("%s has none of the old words", (locale) => {
      expect(oldWordsIn(copy[locale], locale)).toEqual([]);
    });
  });

  it("keeps each placeholder in every locale", () => {
    for (const locale of LOCALES) {
      const assistant = ASSISTANT_TEXT[locale];
      expect(assistant.stepOf).toMatch(STEP_OF);
      expect(assistant.previewOf).toContain("{format}");
      expect(assistant.confirmTitle).toContain("{title}");
      expect(assistant.confirmWhere).toContain("{address}");
      expect(assistant.confirmPrice).toContain("{price}");
      expect(assistant.publishedAt).toContain("{address}");
      expect(SIGN_IN_TEXT[locale].resendIn).toContain("{seconds}");
      const catalog = CATALOG_TEXT[locale];
      for (const count of [
        catalog.moduleOne,
        catalog.moduleMany,
        catalog.topicOne,
        catalog.topicMany,
      ]) {
        expect(count).toContain("{n}");
      }
      for (const name of ["{modules}", "{topics}", "{language}"]) {
        expect(catalog.facts).toContain(name);
      }
      expect(catalog.withCreator).toContain("{creator}");
      expect(APP_PAGES_TEXT[locale].joining).toContain("{route}");
      expect(APP_PAGES_TEXT[locale].joiningBody).toContain("{creator}");
      expect(APPLY_TEXT[locale].doneBody).toContain("{email}");
      expect(ADMIN_TEXT[locale].place).toContain("{n}");
      expect(ADMIN_TEXT[locale].created).toContain("{slug}");
      expect(CONNECT_TEXT[locale].consentTitle).toContain("{client}");
      expect(CONNECT_TEXT[locale].returnsTo).toContain("{host}");
      expect(CONNECT_TEXT[locale].lastUsed).toContain("{date}");
      expect(CREATOR_TEXT[locale].startPaid).toContain("{n}");
      expect(catalog.cardFreeSome).toContain("{n}");
      expect(PROFILE_TEXT[locale].planEnds).toContain("{date}");
      expect(CREATOR_TEXT[locale].moduleNumber).toContain("{n}");
      expect(CREATOR_TEXT[locale].routeBy).toContain("{creator}");
      expect(LESSON_TEXT[locale].whereAmI).toContain("{total}");
      expect(LESSON_TEXT[locale].nextIs).toContain("{title}");
      expect(MY_ROUTES_TEXT[locale].hello).toContain("{name}");
      expect(MY_ROUTES_TEXT[locale].onTopic).toContain("{total}");
      expect(CREATOR_TEXT[locale].inLanguage).toContain("{language}");
      expect(catalog.noResults).toContain("{search}");
      expect(catalog.noResultsInTopic).toContain("{topic}");
    }
  });
});
