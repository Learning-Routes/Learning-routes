import { chapterScript, chapterTimes } from "@learning-routes/core/content/explainer-timing";
import { helloExplainer } from "@learning-routes/core/testing/explainer-hello";
import { describe, expect, it } from "vitest";
import { estimatedPlan } from "../app/explainer/explainer-clock";
import { frameAt } from "../app/explainer/explainer-frame";
import { keyAction } from "../app/explainer/explainer-playback";

const chapter = helloExplainer.chapters[0];
if (!chapter) {
  throw new Error("the fixture has chapters");
}
const plan = estimatedPlan(chapter, "es", "es");
const beatAt = (index: number) =>
  plan.times.beats[index] ?? { start: 0, end: 0, reveals: [], words: [] };

describe("what the stage shows at a moment (STEP 24 §4)", () => {
  it("follows the beats, and shows each part on its marker's word", () => {
    const phrase = beatAt(1);
    expect(frameAt(chapter.beats, plan, phrase.start + 0.01)).toMatchObject({ beat: 1, shown: 0 });
    const [sound, meaning] = phrase.reveals;
    expect(frameAt(chapter.beats, plan, (sound ?? 0) + 0.01).shown).toBe(1);
    expect(frameAt(chapter.beats, plan, (meaning ?? 0) + 0.01).shown).toBe(2);
  });

  it("lights a phrase word by word: said, then the one being said", () => {
    const timeline = beatAt(2);
    const morning = timeline.words.find((word) => word.text === "morning,");
    expect(morning).toBeDefined();
    const during = frameAt(chapter.beats, plan, (morning?.start ?? 0) + 0.01);
    expect(during.lit[0]).toBe(1.5);
    expect(frameAt(chapter.beats, plan, (morning?.end ?? 0) + 0.01).lit[0]).toBe(2);
    expect(during.lit[1]).toBe(0);
  });

  it("shows at once the parts a narration never marks", () => {
    const says = ["Una frase sin marcas que dice Hello y nada más."];
    const beats = [
      {
        piece: { kind: "phrase", words: "Hello", sound: "he-*LOU*", meaning: { es: "Hola" } },
        say: { es: says[0] },
      },
    ] as typeof chapter.beats;
    const unmarked = { says, times: chapterTimes(chapterScript(says)), audio: null };
    expect(frameAt(beats, unmarked, 0.1).shown).toBe(2);
  });

  it("never captions words the voice has not reached", () => {
    const list = beatAt(5);
    const first = list.words[0];
    const frame = frameAt(chapter.beats, plan, (first?.start ?? 0) + 0.01);
    expect(frame.caption.words[0]).toBe("Con");
    const gap = list.words.find((word) => word.text === "cortas.");
    const between = frameAt(chapter.beats, plan, (gap?.end ?? 0) + 0.05);
    expect(between.caption.words.at(-1)).toBe("cortas.");
  });
});

describe("the player's keys", () => {
  it("leaves controls their own keys", () => {
    expect(keyAction(" ", "DIV")).toBe("toggle");
    expect(keyAction(" ", "BUTTON")).toBeNull();
    expect(keyAction("ArrowLeft", "INPUT")).toBeNull();
    expect(keyAction("ArrowLeft", "BUTTON")).toBe("back");
    expect(keyAction("]", "INPUT")).toBe("next");
    expect(keyAction("x", "DIV")).toBeNull();
  });
});
