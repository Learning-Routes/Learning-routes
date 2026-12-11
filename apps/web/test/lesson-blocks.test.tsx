import { BLOCK_TYPES } from "@learning-routes/core/blocks/types";
import { markdownTree } from "@learning-routes/core/content/markdown";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BLOCK_VIEWS } from "../app/app-pages/lesson-blocks";
import { LessonWordsContext } from "../app/app-pages/lesson-context";
import { LessonBlocks } from "../app/app-pages/lesson-parts";
import { lessonWords } from "../app/app-pages/lesson-words.server";
import { OwnHosts } from "../app/own-hosts";

// Every block kind in the schema renders (Platform STEP 8 §1). The student never loses what a
// creator wrote: a kind with no view fails the types, and this.

const FIRST_WORDS = /"es":"([^"*_]{4,})/;
const es = (text: string) => ({ es: text });
const SAMPLES: Record<string, Record<string, unknown>> = {
  concept: { body: es("Palabra **fuerte**\n\n- uno\n- dos\n\n| a |\n| - |\n| 1 |") },
  check: {
    question: es("¿Cuánto es?"),
    options: [
      { label: es("Dos"), correct: true },
      { label: es("Tres"), correct: false },
    ],
    explanation: es("Porque sí."),
  },
  tip: { body: es("Un *consejo*") },
  example: { body: es("Un ejemplo") },
  summary: { body: es("Resumen"), key_points: [es("Punto uno")] },
  drag_drop: {
    intro: es("Une"),
    pairs: [{ term: es("Perro"), definition: es("Dog") }],
  },
  fill_blank: { sentence: es("Hola ___"), blanks: [es("mundo")] },
  code_playground: { body: es("Prueba"), language: "py", code: "print(1)", expected_output: "1" },
  simulation: {
    body: es("Mueve"),
    formula: "a+b",
    variables: [{ name: "a", min: 0, max: 1, default: 0 }],
  },
  scenario: {
    situation: es("Llegas tarde"),
    options: [{ label: es("Corres"), consequence: es("Llegas") }],
  },
  cards: { body: es("Repasa"), cards: [{ front: es("Frente"), back: es("Reverso") }] },
  visual: {
    image_url: "https://example.com/a.png",
    alt_text: es("Un gato"),
    caption: es("Pie de foto"),
  },
  motion: { body: es("Una escena"), scene: "x", narration: es("Narración"), data: {} },
  audio: { audio_url: "https://example.com/a.mp3", transcript: es("Lo que dice") },
  audio_explainer: { body: es("Explicación"), audio_url: "https://example.com/a.mp3" },
  video: { body: es("Mira"), video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  interactive: { title: es("Piano"), creation: "a".repeat(64), description: es("Toca las notas") },
  // Made for the player (Platform STEP 12): the reading page shows what each asks.
  order: { prompt: es("Ordena los pasos"), items: [es("Uno"), es("Dos")] },
  true_false: { prompt: es("Cierto o falso"), statements: [{ text: es("El sol"), answer: true }] },
  estimate: {
    prompt: es("Estima la altura"),
    min: 0,
    max: 10,
    step: 1,
    answer_min: 2,
    answer_max: 4,
  },
  hotspot: {
    prompt: es("Toca la pinza"),
    diagram: "disc_brake",
    spots: [
      { x: 0.1, y: 0.1, label: es("Pinza"), correct: true },
      { x: 0.5, y: 0.5, label: es("Disco"), correct: false },
    ],
  },
  worked_example: { problem: es("Resuelve esto"), steps: [{ label: es("Suma"), work: "1+1" }] },
  speak: { phrase: "Hello there", lang: "en", translation: es("Hola ahí") },
  code_check: {
    prompt: es("Escribe suma"),
    language: "javascript",
    starter: "",
    tests: [{ call: "suma(1, 1)", expected: "2" }],
  },
  open_answer: { prompt: es("Explica el freno"), rubric: [es("Fricción")] },
  sim: { prompt: es("Toca Do mayor"), sim: { kind: "piano_chord", target: [0, 4, 7] } },
};

// The tree core makes on the server, for the fields it makes one for.
const lessonBlock = (kind: string, data: Record<string, unknown>) => ({
  id: "b1",
  kind,
  data: { title: null, ...data },
  md: Object.fromEntries(
    ["body", "intro", "situation", "trailing_content"]
      .filter((field) => data[field])
      .map((field) => [field, { es: markdownTree((data[field] as { es: string }).es) }]),
  ),
});

// The page's loader sends its words; a test hands over the Spanish ones the same way.
const withWords = (page: ReactNode) => (
  <LessonWordsContext.Provider value={lessonWords("es")}>{page}</LessonWordsContext.Provider>
);

const render = (kind: string, data: Record<string, unknown>) =>
  renderToStaticMarkup(
    withWords(
      <LessonBlocks
        blocks={[lessonBlock(kind, data)]}
        locale="es"
        source="es"
        creator="Ana"
        onAllRight={() => undefined}
      />,
    ),
  );

describe("the lesson page", () => {
  it("has a view for every block kind in the schema", () => {
    expect(Object.keys(BLOCK_VIEWS).sort()).toEqual([...BLOCK_TYPES].sort());
  });

  it.each(BLOCK_TYPES)("renders %s, and something of what the creator wrote", (kind) => {
    const sample = SAMPLES[kind];
    expect(sample, kind).toBeDefined();
    const html = render(kind, sample as Record<string, unknown>);
    expect(html.length).toBeGreaterThan(20);
    const words = JSON.stringify(sample).match(FIRST_WORDS)?.[1]?.split(" ")[0];
    if (words) {
      expect(html).toContain(words);
    }
  });

  it("waits for the page to run before framing a creation, and says who made it", () => {
    const html = render("interactive", {
      ...(SAMPLES.interactive as object),
      alt_text: es("Un teclado de una octava"),
      shape: "wide",
    });
    expect(html).not.toContain("<iframe");
    expect(html).toContain('data-shape="wide"');
    expect(html).toContain("necesita un navegador moderno con JavaScript");
    expect(html).toContain("Hecho por Ana. Funciona dentro de esta página.");
    expect(html).toContain("Un teclado de una octava");
    expect(html).toContain('role="status"');
  });

  it("draws Markdown, never its marks", () => {
    const html = render("concept", SAMPLES.concept as never);
    expect(html).toContain("<strong>fuerte</strong>");
    expect(html).toContain("<li>");
    expect(html).toContain("<table");
    expect(html).not.toContain("**");
    expect(html).not.toContain("| a |");
  });

  it("gives a link the safe rel, and no raw HTML ever gets out", () => {
    const html = render("concept", {
      body: es('[a](https://example.com) <script>alert(1)</script> <img src=x onerror="y()">'),
    });
    expect(html).toContain('rel="noopener nofollow ugc"');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
  });

  it("sets an example apart", () => {
    expect(render("example", SAMPLES.example as never)).toContain("lesson-example");
  });

  it("gives an image its alt text, lazily, and refuses one that isn't https", () => {
    const html = render("visual", SAMPLES.visual as never);
    expect(html).toContain('alt="Un gato"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("Pie de foto");
    const refused = render("visual", {
      image_url: "javascript:alert(1)",
      alt_text: es("Un gato"),
    });
    expect(refused).not.toContain("<img");
    expect(refused).toContain("Un gato");
  });

  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ"],
    ["https://vimeo.com/76979871"],
  ])("loads no third party until asked, for %s", (url) => {
    const html = render("video", { video_url: url });
    expect(html).not.toContain("<iframe");
    expect(html).toContain("<button");
  });

  it("makes any other video address a link, and an unsafe one nothing", () => {
    const other = render("video", { video_url: "https://example.com/a.mp4" });
    expect(other).toContain('href="https://example.com/a.mp4"');
    expect(other).not.toContain("<button");
    const unsafe = render("video", { video_url: "javascript:alert(1)" });
    expect(unsafe).not.toContain("javascript:");
  });

  it("plays a video kept on our own hosts in place, with its captions", () => {
    const hash = "ab".repeat(32);
    const html = renderToStaticMarkup(
      withWords(
        <OwnHosts value={["https://learningroutes.com"]}>
          <LessonBlocks
            blocks={[
              lessonBlock("video", {
                video_url: `https://learningroutes.com/video/${hash}.mp4`,
                subtitles_url: `https://learningroutes.com/video/${hash}.vtt`,
              }),
            ]}
            locale="es"
            source="es"
            creator="Ana"
            onAllRight={() => undefined}
          />
        </OwnHosts>,
      ),
    );
    expect(html).toContain("<video");
    expect(html).toContain(`src="https://learningroutes.com/video/${hash}.mp4"`);
    expect(html).toContain('kind="captions"');
    expect(html).not.toContain("<a ");
  });

  it("makes each card a button, with both faces there to read", () => {
    const html = render("cards", SAMPLES.cards as never);
    expect(html).toContain("<button");
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Frente");
    expect(html).toContain("Reverso");
  });
});
