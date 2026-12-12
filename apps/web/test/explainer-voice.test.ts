import { estimatedAlignment } from "@learning-routes/core/content/explainer-timing";
import { narrationOf } from "@learning-routes/core/content/explainer-voice";
import { helloExplainer } from "@learning-routes/core/testing/explainer-hello";
import { voicePath } from "@learning-routes/core/voice";
import { afterEach, describe, expect, it, vi } from "vitest";
import { estimatedPlan } from "../app/explainer/explainer-clock";
import { recordedPlans } from "../app/explainer/explainer-voice";

const chapters = helloExplainer.chapters;
const estimated = () => chapters.map((chapter) => estimatedPlan(chapter, "es", "es"));

afterEach(() => vi.unstubAllGlobals());

describe("finding the chapters' recordings (STEP 24 §3)", () => {
  it("asks once which are recorded, and times only those from their alignment", async () => {
    const first = narrationOf(chapters[0] as (typeof chapters)[number], "es", "es");
    const path = await voicePath(first.lang, first.text);
    const hash = path.slice("/voz/".length, -".mp3".length);
    // A recording that says the chapter slower than the estimate.
    const slow = estimatedAlignment(first.text, 7);
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (address: string) => {
      asked.push(address);
      if (address.startsWith("/voz/grabadas")) {
        return Response.json({ recorded: [hash] });
      }
      return address === path.replace(".mp3", ".json")
        ? Response.json(slow)
        : new Response(null, { status: 404 });
    });
    const plans = await recordedPlans(chapters, estimated(), "es", "es");
    expect(asked).toHaveLength(2);
    expect(asked[0]?.split("h=")[1]?.split(",")).toHaveLength(4);
    expect(plans[0]?.audio).toBe(path);
    expect(plans[0]?.times.duration).toBeGreaterThan((estimated()[0]?.times.duration ?? 0) * 1.5);
    expect(plans[1]?.audio).toBeNull();
  });

  it("keeps the estimates when the question fails", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("offline");
    });
    const plans = await recordedPlans(chapters, estimated(), "es", "es");
    expect(plans.map((plan) => plan.audio)).toEqual([null, null, null, null]);
  });
});
