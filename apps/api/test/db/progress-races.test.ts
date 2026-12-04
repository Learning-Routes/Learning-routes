import type { ProgressRecord } from "@learning-routes/core/repos/ports";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { describe, expect, it } from "vitest";
import { pgRepos } from "../../src/db/repos/index";
import { actAs, backendPid, blockedOrDone, newUser, URLS } from "./connect";
import { newEnrollment, newRoute, newSpace, newVersion } from "./fixtures";

// Two answers to one topic at once, on two connections: each reads the topic's blocks and writes
// them all back. The second waits for the first, so it reads what the first saved and both stay.

const block = (blockId: string) =>
  ({ blockId, correct: true, completedAt: 1 }) as unknown as ProgressRecord["blocks"][number];

describe("two answers to one topic at once", () => {
  it("makes the second wait, so neither answer is lost", async () => {
    const setup = new pg.Client({ connectionString: URLS.migrator });
    const one = new pg.Client({ connectionString: URLS.migrator });
    const two = new pg.Client({ connectionString: URLS.migrator });
    await Promise.all([setup.connect(), one.connect(), two.connect()]);
    try {
      const learnerId = await newUser(setup);
      const spaceId = await newSpace(setup, "progress-race");
      await setup.query(
        "insert into memberships (space_id, user_id, role) values ($1, $2, 'student')",
        [spaceId, learnerId],
      );
      const routeId = await newRoute(setup, spaceId);
      await newVersion(setup, spaceId, routeId);
      const enrollmentId = await newEnrollment(setup, spaceId, routeId, learnerId);
      const lessonId = crypto.randomUUID();
      const twoPid = await backendPid(two);
      for (const db of [one, two]) {
        await db.query("begin");
        await actAs(db, learnerId);
      }
      const answer = async (db: pg.Client, blockId: string) => {
        const { learning } = pgRepos(drizzle(db, { casing: "snake_case" }));
        await learning.lockProgress(spaceId, enrollmentId);
        const [record] = await learning.progress(spaceId, enrollmentId);
        return learning.saveProgress(spaceId, learnerId, {
          enrollmentId,
          lessonId,
          status: "in_progress",
          completedAt: null,
          blocks: [...(record?.blocks ?? []), block(blockId)],
        });
      };
      expect(await answer(one, "first")).toEqual({ ok: true, value: undefined });
      const waiting = answer(two, "second");
      await blockedOrDone(twoPid, waiting);
      await one.query("commit");
      expect(await waiting).toEqual({ ok: true, value: undefined });
      await two.query("commit");
      const { rows } = await setup.query(
        "select blocks from progress where enrollment_id = $1 and lesson_id = $2",
        [enrollmentId, lessonId],
      );
      const kept = rows.flatMap((row) => row.blocks as { blockId: string }[]);
      expect(kept.map((entry) => entry.blockId)).toEqual(["first", "second"]);
    } finally {
      await Promise.all([setup.end(), one.end(), two.end()]);
    }
  });
});
