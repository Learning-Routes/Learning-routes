import { describe, expect, it } from "vitest";
import { runAction } from "../../src/actions/define";
import { ACTIONS } from "../../src/actions/registry";
import { ROUTE, SPACE, STAFF, testCtx, testWorld, type World } from "./test-ctx";

// A draft's practice (the student's player on what is not published): graded, kept nowhere.

const draftOf = (world: World) => {
  const row = world.drafts.get(ROUTE);
  if (!row) {
    throw new Error("the world has no draft");
  }
  return row;
};

const CHECK = {
  type: "check",
  question: { es: "¿Qué alimenta la masa madre?" },
  options: [
    { label: { es: "La harina" }, correct: true },
    { label: { es: "La sal" }, correct: false },
  ],
};

async function aTopic(world: World) {
  const ctx = testCtx("ui", world, STAFF.owner);
  const run = async (name: string, input: Record<string, unknown>) => {
    const result = await runAction(ACTIONS, name as never, input, ctx);
    if (!result.ok) {
      throw new Error(`${name} failed`);
    }
    return result.output as { id: string; ids: string[]; revision: number };
  };
  const module = await run("module.add", {
    routeId: ROUTE,
    expectedRevision: draftOf(world).revision,
    title: { es: "M" },
  });
  const lesson = await run("lesson.add", {
    routeId: ROUTE,
    expectedRevision: module.revision,
    moduleId: module.id,
    title: { es: "L" },
  });
  const blocks = await run("blocks.add", {
    routeId: ROUTE,
    expectedRevision: lesson.revision,
    lessonId: lesson.id,
    blocks: [{ type: "concept", body: { es: "Harina y agua." } }, CHECK],
  });
  return { ctx, ids: blocks.ids };
}

describe("route.practice", () => {
  it("shows a draft's topic as the player does, without its answers", async () => {
    const world = testWorld();
    const { ctx, ids } = await aTopic(world);
    const result = await runAction(ACTIONS, "route.practice", { routeId: ROUTE, topic: 1 }, ctx);
    expect(result.ok).toBe(true);
    const view = (result as { output: { beats: { id: string; gradable: boolean }[] } }).output;
    expect(view.beats.map((beat) => beat.id)).toEqual(ids);
    expect(view.beats[1]?.gradable).toBe(true);
    expect(JSON.stringify(view.beats[1])).not.toContain("correct");
    const nowhere = await runAction(ACTIONS, "route.practice", { routeId: ROUTE, topic: 9 }, ctx);
    expect(nowhere).toMatchObject({ ok: false, code: "not_found" });
  });

  it("is not for a student", async () => {
    const world = testWorld();
    await aTopic(world);
    const result = await runAction(
      ACTIONS,
      "route.practice",
      { routeId: ROUTE, topic: 1 },
      testCtx("ui", world, "student-1"),
    );
    expect(result.ok).toBe(false);
  });
});

describe("route.practice_answer", () => {
  it("grades like a student's answer, shows the answer after the second miss, and keeps nothing", async () => {
    const world = testWorld();
    const { ctx, ids } = await aTopic(world);
    const revision = draftOf(world).revision;
    const answer = (choice: number, tried: number) =>
      runAction(
        ACTIONS,
        "route.practice_answer",
        { routeId: ROUTE, blockId: ids[1], tried, submission: { option_index: choice } },
        ctx,
      );
    const wrong = await answer(1, 0);
    expect(wrong).toMatchObject({
      ok: true,
      output: { correct: false, attempts: 1, solution: null },
    });
    const again = await answer(1, 1);
    expect(again).toMatchObject({ ok: true, output: { correct: false, attempts: 2 } });
    expect((again as { output: { solution: unknown } }).output.solution).not.toBeNull();
    const right = await answer(0, 2);
    expect(right).toMatchObject({ ok: true, output: { correct: true, xp: { gained: 0 } } });
    expect(draftOf(world).revision).toBe(revision);
    const missing = await runAction(
      ACTIONS,
      "route.practice_answer",
      { routeId: ROUTE, blockId: SPACE, tried: 0, submission: {} },
      ctx,
    );
    expect(missing).toMatchObject({ ok: false, code: "not_found" });
  });
});
