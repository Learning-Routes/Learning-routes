import { describe, expect, it } from "vitest";
import { required } from "../../src/content/player-view";
import { helloExplainer } from "../explainer-hello";

// What a learner must do before a topic counts as done.

describe("required", () => {
  it("holds a topic on an answerable question and on an explainer, not on reading", () => {
    const check = {
      question: { es: "¿Cuál?" },
      options: [
        { label: { es: "Sí" }, correct: true },
        { label: { es: "No" }, correct: false },
      ],
    };
    expect(required("check", check)).toBe(true);
    expect(required("motion", { scene: "explainer", data: helloExplainer })).toBe(true);
    expect(required("motion", { scene: "timeline" })).toBe(false);
    expect(required("concept", { body: { es: "Texto" } })).toBe(false);
  });
});
