import { describe, expect, it } from "vitest";
import { runAction } from "../../src/actions/define";
import { ACTIONS } from "../../src/actions/registry";
import type { RouteMapView } from "../../src/actions/route-map";
import { ENROLLMENT, ENROLLMENTS, ROUTE, SPACE, testCtx, testWorld } from "./test-ctx";

const FIRST = "0192d3a0-0000-7000-8000-0000000000c1";
const SECOND = "0192d3a0-0000-7000-8000-0000000000c2";
const SECOND_MODULE = "0192d3a0-0000-7000-8000-0000000000d2";
const THIRD_MODULE = "0192d3a0-0000-7000-8000-0000000000d3";

// The test world's published route, with two topics in its first module.
function worldWithTopics() {
  const world = testWorld();
  const snapshot = world.versions.get(`${ROUTE}:1`)?.snapshot;
  const moduleId = snapshot?.modules[0]?.id ?? "";
  snapshot?.lessons.push(
    { id: FIRST, moduleId, position: "G", title: { en: "First" } },
    { id: SECOND, moduleId, position: "V", title: { en: "Second" } },
  );
  return world;
}

const mapOf = async (world: ReturnType<typeof testWorld>, enrollmentId = ENROLLMENT) =>
  runAction(ACTIONS, "enrollment.map", { enrollmentId }, testCtx("ui", world, "student-1"));

describe("enrollment.map", () => {
  it("names every topic in order, with nothing done and the first one current", async () => {
    const answer = await mapOf(worldWithTopics());
    expect(answer.ok).toBe(true);
    const view = (answer as { output: RouteMapView }).output;
    expect(view.current).toBe(1);
    expect(view.finished).toBe(false);
    expect(view.modules[0]?.topics).toEqual([
      { number: 1, title: { en: "First" }, done: false },
      { number: 2, title: { en: "Second" }, done: false },
    ]);
  });

  it("marks what is finished and moves on to the next topic", async () => {
    const world = worldWithTopics();
    const ctx = testCtx("ui", world, "student-1");
    await ctx.repos.learning.saveProgress(SPACE, "student-1", {
      enrollmentId: ENROLLMENT,
      lessonId: FIRST,
      status: "completed",
      completedAt: 1,
      blocks: [],
    });
    const view = ((await mapOf(world)) as { output: RouteMapView }).output;
    expect(view.current).toBe(2);
    expect(view.modules[0]?.topics.map((topic) => topic.done)).toEqual([true, false]);
  });

  it("does not exist for another student", async () => {
    const answer = await mapOf(worldWithTopics(), ENROLLMENTS["student-2"]);
    expect(answer).toMatchObject({ ok: false, code: "not_found" });
  });

  it("keeps a paid route's later modules locked until the student pays, or holds Plus", async () => {
    for (const bought of ["route", "plus"] as const) {
      const world = worldWithTopics();
      const snapshot = world.versions.get(`${ROUTE}:1`)?.snapshot;
      if (!snapshot) {
        throw new Error("the test world has a published route");
      }
      snapshot.route.pricing = "paid";
      snapshot.modules.push({
        ...structuredClone(snapshot.modules[0] as (typeof snapshot.modules)[number]),
        id: SECOND_MODULE,
        position: "Z",
      });
      const locks = async () =>
        ((await mapOf(world)) as { output: RouteMapView }).output.modules.map((m) => m.locked);
      expect(await locks()).toEqual([false, true]);
      world.paid.add(bought === "route" ? `student-1:${ROUTE}` : "student-1:plus");
      expect(await locks()).toEqual([false, false]);
    }
  });

  it("opens as many modules to everyone as the route says, read live", async () => {
    const world = worldWithTopics();
    const snapshot = world.versions.get(`${ROUTE}:1`)?.snapshot;
    if (!snapshot) {
      throw new Error("the test world has a published route");
    }
    snapshot.route.pricing = "paid";
    const base = snapshot.modules[0] as (typeof snapshot.modules)[number];
    for (const [index, id] of [SECOND_MODULE, THIRD_MODULE].entries()) {
      snapshot.modules.push({ ...structuredClone(base), id, position: `Z${index}` });
    }
    const locks = async () =>
      ((await mapOf(world)) as { output: RouteMapView }).output.modules.map((m) => m.locked);
    expect(await locks()).toEqual([false, true, true]);
    world.freeModules.set(ROUTE, 2);
    expect(await locks()).toEqual([false, false, true]);
  });
});
