import { describe, expect, it } from "vitest";
import { explainerProblems, motionProblems } from "../../src/content/explainer";
import { revealsOf } from "../../src/content/explainer-pieces";
import {
  type Alignment,
  chapterScript,
  chapterTimes,
  estimatedAlignment,
  findSaid,
  spokenText,
} from "../../src/content/explainer-timing";
import { explainerNarrations, narrationOf } from "../../src/content/explainer-voice";
import { parseLesson } from "../../src/content/parser";
import { problemsIn } from "../../src/content/route-document";
import { helloExplainer } from "../explainer-hello";

// biome-ignore lint/suspicious/noExplicitAny: a copy of the fixture the tests break on purpose, field by field
type Editable = any;
const copy = (): Editable => structuredClone(helloExplainer);

describe("an explainer's narration and timing (STEP 24 §3)", () => {
  it("speaks the narration without its markers, and finds where each marker falls", () => {
    expect(spokenText("La primera es  [1]Hello.  [2]Hola")).toBe("La primera es Hello. Hola");
    const script = chapterScript(["Dices [1]Good morning.", "Y [1]Good night [2]al irte."]);
    expect(script.text).toBe("Dices Good morning. Y Good night al irte.");
    expect(script.beats[0]).toEqual({ start: 0, end: 19, marks: [6] });
    expect(script.text.slice(script.beats[1]?.marks[0]).startsWith("Good night")).toBe(true);
    expect(script.text.slice(script.beats[1]?.marks[1]).startsWith("al irte")).toBe(true);
  });

  it("times beats, reveals and words from a recording's alignment", () => {
    const script = chapterScript(["Hola [1]Hello.", "Adiós [1]Bye."]);
    const alignment: Alignment = {
      characters: [...script.text],
      character_start_times_seconds: [...script.text].map((_, i) => i * 0.1),
      character_end_times_seconds: [...script.text].map((_, i) => i * 0.1 + 0.1),
    };
    const times = chapterTimes(script, alignment);
    expect(times.beats[0]?.start).toBe(0);
    expect(times.beats[0]?.reveals[0]).toBeCloseTo(0.5);
    expect(times.beats[1]?.start).toBeCloseTo(1.2);
    expect(times.beats[0]?.end).toBe(times.beats[1]?.start);
    expect(times.duration).toBeCloseTo(script.text.length * 0.1);
    const hello = findSaid(times.beats[0]?.words ?? [], "hello");
    expect(hello?.[0]?.start).toBeCloseTo(0.5);
  });

  it("falls back to the estimate when the alignment belongs to other words", () => {
    const script = chapterScript(["Hola [1]Hello."]);
    const wrong = estimatedAlignment("Something else entirely");
    expect(chapterTimes(script, wrong)).toEqual(chapterTimes(script, null));
  });

  it("finds a phrase across punctuation, case and accents, and not a different one", () => {
    const { beats } = chapterTimes(chapterScript(["¡Escucha! [1]Hi! I'm Emma. What's your name?"]));
    const words = beats[0]?.words ?? [];
    expect(findSaid(words, "hi, i'm emma")?.map((word) => word.text)).toEqual([
      "Hi!",
      "I'm",
      "Emma.",
    ]);
    expect(findSaid(words, "escucha")).not.toBeNull();
    expect(findSaid(words, "I am Emma")).toBeNull();
  });

  it("finds a hyphenated phrase, said as one word, and the words it spans", () => {
    const { beats } = chapterTimes(chapterScript(["Mira: [1]twenty-one, veintiuno. Forty five."]));
    const words = beats[0]?.words ?? [];
    expect(findSaid(words, "twenty-one")?.map((word) => word.text)).toEqual(["twenty-one,"]);
    expect(findSaid(words, "forty-five")?.map((word) => word.text)).toEqual(["Forty", "five."]);
    expect(findSaid(words, "one veintiuno")?.map((word) => word.text)).toEqual([
      "twenty-one,",
      "veintiuno.",
    ]);
    expect(findSaid(words, "twenty-two")).toBeNull();
  });
});

describe("an explainer's rules (STEP 24 §2)", () => {
  it("accepts Hello y goodbye: four chapters of 30 seconds to 3 minutes", () => {
    expect(explainerProblems(helloExplainer)).toEqual([]);
    const durations = helloExplainer.chapters.map(
      (chapter) =>
        chapterTimes(chapterScript(chapter.beats.map((beat) => beat.say.es ?? ""))).duration,
    );
    for (const seconds of durations) {
      expect(seconds).toBeGreaterThan(30);
      expect(seconds).toBeLessThan(180);
    }
  });

  it("uses most of the pieces, as the owner asked", () => {
    const kinds = new Set(
      helloExplainer.chapters.flatMap((chapter) => chapter.beats.map((beat) => beat.piece.kind)),
    );
    expect(kinds.size).toBe(8);
  });

  it("refuses more markers than the piece has parts", () => {
    const data = copy();
    data.chapters[0].beats[1].say.es =
      "[1]Hello [2]he-lóu [3]hola, a cualquier hora del día, con cualquiera.";
    expect(explainerProblems(data)).toContainEqual(
      "data.chapters[0].beats[1].say.es: a phrase shows 2 parts, so at most 2 markers",
    );
    expect(revealsOf(data.chapters[0].beats[1].piece)).toBe(2);
  });

  it("refuses English on screen that the voice never says", () => {
    const data = copy();
    data.chapters[0].beats[2].say.es = data.chapters[0].beats[2].say.es.replace(
      "Good afternoon",
      "algo",
    );
    expect(explainerProblems(data)).toContainEqual(
      'data.chapters[0].beats[2].say.es: the screen shows "Good afternoon", so the voice says it',
    );
  });

  it("refuses a beat over 45 words, a chapter too long or too short, and a wrong answer", () => {
    const long = copy();
    long.chapters[0].beats[1].say.es += " palabra".repeat(40);
    expect(explainerProblems(long).join("\n")).toContain("at most 45 words a beat");

    const short = copy();
    short.chapters[2].beats = short.chapters[2].beats.slice(0, 2);
    short.chapters[2].beats[0].say.es = "Adiós. [1]Corto.";
    short.chapters[2].beats[1].say.es = "Goodbye. [1]Se dice así. [2]Adiós.";
    expect(explainerProblems(short).join("\n")).toContain("at least 30 seconds");

    const answer = copy();
    answer.chapters[0].check.answer = 3;
    expect(explainerProblems(answer)).toContainEqual(
      "data.chapters[0].check.answer: the number of one of its options, counting from 0",
    );
  });

  it("refuses narration missing a language of the chapter and a speaker outside the dialogue", () => {
    const data = copy();
    (data.chapters[0].title as Record<string, string>).en = "Greeting by the time of day";
    data.chapters[1].beats[4].piece.lines[1].by = "Ana";
    const problems = explainerProblems(data);
    expect(
      problems.some((p) =>
        p.startsWith("data.chapters[0].beats[0].say: needs the narration in en"),
      ),
    ).toBe(true);
    expect(problems).toContainEqual(
      "data.chapters[1].beats[4].piece.lines[1].by: one of Emma and Leo",
    );
  });

  it("names the path of a field the format does not know", () => {
    const missing = explainerProblems({ chapters: [{ title: { es: "x" } }] })[0] ?? "";
    expect(missing.startsWith("data.chapters[0].")).toBe(true);
    expect((explainerProblems({ chapters: [] })[0] ?? "").startsWith("data.chapters: ")).toBe(true);
  });

  it("checks only explainer scenes among motion blocks", () => {
    expect(motionProblems({ type: "motion", scene: "agreement", data: {} })).toEqual([]);
    expect(motionProblems({ type: "concept" })).toEqual([]);
    expect(motionProblems({ type: "motion", scene: "explainer", data: {} })).not.toEqual([]);
  });
});

describe("where explainers come in", () => {
  const route = (data: unknown) => ({
    slug: "ingles",
    title: { es: "Inglés" },
    source_locale: "es",
    modules: [
      {
        title: { es: "Saludos" },
        lessons: [
          {
            title: { es: "Hello y goodbye" },
            blocks: [{ type: "motion", scene: "explainer", data }],
          },
        ],
      },
    ],
  });

  it("import_route takes a good one and names each problem of a bad one at its block", () => {
    expect(problemsIn(route(helloExplainer)).ok).toBe(true);
    const bad = copy();
    bad.chapters[0].check.answer = 9;
    const check = problemsIn(route(bad));
    expect(check.ok).toBe(false);
    expect(check.ok ? [] : check.problems).toContainEqual(
      "modules[0].lessons[0].blocks[0]: data.chapters[0].check.answer: the number of one of its options, counting from 0",
    );
  });

  it("a written lesson's ## Motion: explainer becomes the block, or a concept when it cannot play", () => {
    const lesson = (data: unknown) =>
      `## Motion: explainer\n\n${JSON.stringify({ narration: "Saludos en inglés.", data })}\n`;
    expect(parseLesson(lesson(helloExplainer), { locale: "es" })[0]?.type).toBe("motion");
    expect(parseLesson(lesson({ chapters: [] }), { locale: "es" })[0]?.type).toBe("concept");
  });
});

describe("what a chapter's recording says (STEP 24 §3)", () => {
  it("tells a chapter in the reader's language when every beat has it, else in the route's", () => {
    const chapter = helloExplainer.chapters[0] as (typeof helloExplainer.chapters)[number];
    expect(narrationOf(chapter, "en", "es").lang).toBe("es");
    const told = narrationOf(chapter, "es", "es");
    expect(told.text.startsWith("En este capítulo vas a aprender")).toBe(true);
    expect(told.text).not.toContain("[1]");
    expect(told.text).toBe(chapterScript(told.says).text);
  });

  it("lists every chapter of a route's explainers once, and nothing for other blocks", () => {
    const blocks = [
      { kind: "motion", data: { scene: "explainer", data: helloExplainer } },
      { kind: "motion", data: { scene: "explainer", data: helloExplainer } },
      { kind: "motion", data: { scene: "agreement", data: {} } },
      { kind: "concept", data: {} },
    ];
    const narrations = explainerNarrations(blocks);
    expect(narrations).toHaveLength(4);
    expect(narrations.every((narration) => narration.lang === "es")).toBe(true);
  });
});
