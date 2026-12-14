import { describe, expect, it } from "vitest";
import { runAction } from "../../src/actions/define";
import { ACTIONS } from "../../src/actions/registry";
import { helloExplainer } from "../explainer-hello";
import { ROUTE, SPACE, STAFF, testCtx, testWorld, type World } from "./test-ctx";

// Fixing a block already in a draft: replaced in place, or taken out, at the revision read.

const draftOf = (world: World) => {
  const row = world.drafts.get(ROUTE);
  if (!row) {
    throw new Error("the world has no draft");
  }
  return row;
};

async function twoBlocks(world: World) {
  const ctx = testCtx("mcp", world, STAFF.owner);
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
    blocks: [
      { type: "concept", body: { es: "Uno" } },
      { type: "tip", body: { es: "Dos" } },
    ],
  });
  return { ctx, ids: blocks.ids, revision: blocks.revision };
}

const replace = (ctx: ReturnType<typeof testCtx>, input: Record<string, unknown>) =>
  runAction(ACTIONS, "block.replace", { routeId: ROUTE, ...input }, ctx);

describe("block.replace", () => {
  it("rewrites the block in place and moves the revision", async () => {
    const world = testWorld();
    const { ctx, ids, revision } = await twoBlocks(world);
    const result = await replace(ctx, {
      expectedRevision: revision,
      blockId: ids[0],
      block: { type: "concept", body: { es: "Uno, mejor" } },
    });
    expect(result).toMatchObject({ ok: true, output: { revision: revision + 1 } });
    const block = draftOf(world).blocks.find((entry) => entry.id === ids[0]);
    expect(block?.data).toMatchObject({ body: { es: "Uno, mejor" } });
    expect(draftOf(world).blocks).toHaveLength(2);
  });

  it("refuses another type, a bad block, a bad explainer, a stale revision and a missing block", async () => {
    const world = testWorld();
    const { ctx, ids, revision } = await twoBlocks(world);
    const body = { body: { es: "X" } };
    const cases: [Record<string, unknown>, string][] = [
      [{ expectedRevision: revision, blockId: ids[0], block: { type: "tip", ...body } }, "invalid"],
      [{ expectedRevision: revision, blockId: ids[0], block: { type: "nada" } }, "invalid"],
      [
        { expectedRevision: revision - 1, blockId: ids[0], block: { type: "concept", ...body } },
        "conflict",
      ],
      [
        { expectedRevision: revision, blockId: SPACE, block: { type: "concept", ...body } },
        "not_found",
      ],
    ];
    for (const [input, code] of cases) {
      expect(await replace(ctx, input)).toMatchObject({ ok: false, code });
    }
    const broken = structuredClone(helloExplainer);
    broken.chapters[0]?.beats.splice(0);
    const explainer = { type: "motion", title: { es: "V" }, scene: "explainer", data: broken };
    expect(
      await replace(ctx, { expectedRevision: revision, blockId: ids[0], block: explainer }),
    ).toMatchObject({ ok: false, code: "invalid" });
    expect(draftOf(world).revision).toBe(revision);
  });

  it("is refused to an assistant", async () => {
    const world = testWorld();
    const { ids, revision } = await twoBlocks(world);
    const result = await replace(testCtx("mcp", world, STAFF.assistant), {
      expectedRevision: revision,
      blockId: ids[0],
      block: { type: "concept", body: { es: "No" } },
    });
    expect(result.ok).toBe(false);
  });
});

describe("block.remove", () => {
  it("takes the block out of the draft at the revision read", async () => {
    const world = testWorld();
    const { ctx, ids, revision } = await twoBlocks(world);
    const removed = await runAction(
      ACTIONS,
      "block.remove",
      { routeId: ROUTE, expectedRevision: revision, blockId: ids[1] },
      ctx,
    );
    expect(removed).toMatchObject({ ok: true, output: { revision: revision + 1 } });
    const again = await runAction(
      ACTIONS,
      "block.remove",
      { routeId: ROUTE, expectedRevision: revision + 1, blockId: ids[1] },
      ctx,
    );
    expect(again).toMatchObject({ ok: false, code: "not_found" });
  });
});
