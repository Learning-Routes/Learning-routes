import { defineAction, runAction } from "@learning-routes/core/actions/define";
import { ENTRY_ACTIONS } from "@learning-routes/core/actions/entries";
import { ACTION_NAMES, ENTRY_NAMES } from "@learning-routes/core/actions/names";
import { ACTIONS } from "@learning-routes/core/actions/registry";
import { drizzle } from "drizzle-orm/node-postgres";
import type pg from "pg";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { pgRepos } from "../../src/db/repos/index";
import { pgTenancy } from "../../src/db/tenancy";
import { actAs, newUser, rolledBack, URLS } from "./connect";
import { newEnrollment, newRoute, newSpace, newVersion } from "./fixtures";

// The two-tenant test through the actions (Platform STEP 2 §3.9): A calls every
// registered action with B's resource ids, and gets not_found, under lr_app's
// row-level security, with core's checks in place. §6 adds each new action here.

const REVIEW_ID = "0192d3a0-0000-7000-8000-0000000000c1";

/**
 * The rows of the given spaces and users in every table that has them, read as the
 * migrator. Only theirs: other test files commit rows while this one runs.
 */
async function everyTable(db: pg.Client, spaces: string[], users: string[]) {
  const { rows } = await db.query(
    `select table_name, bool_or(column_name = 'space_id') as by_space
       from information_schema.columns
      where table_schema = 'public' and column_name in ('space_id', 'user_id')
      group by table_name order by 1`,
  );
  const counts: Record<string, number> = {};
  for (const { table_name: table, by_space: bySpace } of rows) {
    const [column, ids] = bySpace ? ["space_id", spaces] : ["user_id", users];
    counts[table] = (
      await db.query(`select count(*)::int as n from "${table}" where ${column} = any($1)`, [ids])
    ).rows[0]?.n;
  }
  counts.spaces = (
    await db.query("select count(*)::int as n from spaces where id = any($1)", [spaces])
  ).rows[0]?.n;
  return counts;
}

describe("two tenants, through every action", () => {
  it("answers not_found to A for every registered action with B's ids, and changes nothing", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const a = await newUser(db);
      const b = await newUser(db);
      const spaceA = await newSpace(db, "space-a");
      const spaceB = await newSpace(db, "space-b");
      await db.query(
        "insert into memberships (space_id, user_id, role) values ($1, $2, 'owner'), ($3, $4, 'owner')",
        [spaceA, a, spaceB, b],
      );
      const routeB = await newRoute(db, spaceB, "b-route");
      const closedB = await newRoute(db, spaceB, "b-closed");
      await db.query("update routes set access = 'closed' where id = $1", [closedB]);
      for (const route of [routeB, closedB]) {
        await newVersion(db, spaceB, route, 1);
        await db.query("update routes set latest_published_version = 1 where id = $1", [route]);
      }
      const { rows: modules } = await db.query(
        `insert into modules (space_id, route_id, position, title) values ($1, $2, 'V', '{"en": "M"}') returning id`,
        [spaceB, routeB],
      );
      const { rows: lessons } = await db.query(
        `insert into lessons (space_id, route_id, module_id, position, title) values ($1, $2, $3, 'V', '{"en": "L"}') returning id`,
        [spaceB, routeB, modules[0]?.id],
      );
      const enrollmentB = await newEnrollment(db, spaceB, routeB, b);
      const routeA = await newRoute(db, spaceA, "a-route");
      const inputs: Record<string, unknown> = {
        "space.get": { spaceId: spaceB },
        "space.update": { spaceId: spaceB, brandColor: "#6a2ea0" },
        "catalog.request": { routeId: routeB },
        "catalog.withdraw": { routeId: routeB },
        // The operator's: to anyone who is not one, it does not exist.
        "catalog.decide": { listingId: crypto.randomUUID(), decision: "approve" },
        "catalog.feature": { listingId: crypto.randomUUID(), position: 1 },
        "admin.overview": {},
        "space.create": {
          name: "Otro",
          slug: `otro-${crypto.randomUUID()}`,
          ownerEmail: "a@example.com",
          locale: "es",
        },
        "application.decide": { applicationId: crypto.randomUUID(), status: "invited" },
        "application.invite": {
          applicationId: crypto.randomUUID(),
          tokenHash: "x".repeat(32),
          expiresAt: Date.now() + 60_000,
        },
        "invitation.accept": { tokenHash: "x".repeat(32), slug: `otro-${crypto.randomUUID()}` },
        "membership.add": { spaceId: spaceB, userId: a, role: "owner" },
        "route.create": {
          spaceId: spaceB,
          slug: "stolen",
          title: { en: "S" },
          sourceLocale: "en",
          access: "open",
          pricing: "free",
        },
        "route.get": { routeId: routeB },
        "route.set_price": {
          routeId: routeB,
          expectedRevision: 0,
          priceMinor: 100,
          currency: "USD",
        },
        "route.preview": { routeId: routeB },
        "route.practice": { routeId: routeB, topic: 1 },
        "route.practice_answer": {
          routeId: routeB,
          blockId: crypto.randomUUID(),
          tried: 0,
          submission: {},
        },
        "route.upload": { spaceId: spaceB, document: "# Robada", format: "markdown" },
        "route.list": { spaceId: spaceB },
        "module.add": { routeId: routeB, expectedRevision: 0, title: { en: "M" } },
        "lesson.add": {
          routeId: routeB,
          moduleId: modules[0]?.id,
          expectedRevision: 0,
          title: { en: "L" },
        },
        "block.add": {
          routeId: routeB,
          lessonId: lessons[0]?.id,
          expectedRevision: 0,
          block: { type: "concept", title: { en: "T" }, body: { en: "B" } },
        },
        "route.import": { routeId: routeB, expectedRevision: 0, document: {} },
        "route.update": { routeId: routeB, expectedRevision: 0, title: { es: "Ajena" } },
        "blocks.add": {
          routeId: routeB,
          expectedRevision: 0,
          lessonId: crypto.randomUUID(),
          blocks: [{ type: "concept", body: { es: "Ajeno" } }],
        },
        "block.remove": { routeId: routeB, expectedRevision: 0, blockId: crypto.randomUUID() },
        "block.replace": {
          routeId: routeB,
          expectedRevision: 0,
          blockId: crypto.randomUUID(),
          block: { type: "concept", body: { es: "Ajeno" } },
        },
        "route.publish": { routeId: routeB, expectedRevision: 0 },
        "creation.upload": {
          routeId: routeB,
          expectedRevision: 0,
          lessonId: lessons[0]?.id,
          title: { es: "Ajena" },
          source: "<p>x</p>",
        },
        "asset.upload": {
          spaceId: spaceB,
          file: Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]),
        },
        // A route in a space A cannot see.
        "enrollment.create": { routeId: closedB },
        "enrollment.upgrade": { enrollmentId: enrollmentB },
        "lesson.read": { enrollmentId: enrollmentB },
        "enrollment.map": { enrollmentId: enrollmentB },
        "lesson.play": { enrollmentId: enrollmentB, topic: 1 },
        "lesson.answer": {
          enrollmentId: enrollmentB,
          blockId: crypto.randomUUID(),
          submission: {},
        },
        "lesson.finish": { enrollmentId: enrollmentB, topic: 1 },
        // The day's review (roadmap 4): B's enrollment does not exist for A.
        "review.today": { enrollmentId: enrollmentB },
        "review.answer": {
          enrollmentId: enrollmentB,
          blockId: crypto.randomUUID(),
          submission: {},
        },
        // A route's community (Platform STEP 17): B's route does not exist for A.
        "community.list": { routeId: routeB },
        "community.post": { routeId: routeB, kind: "note", body: "ajeno" },
        "community.reply": { routeId: routeB, postId: crypto.randomUUID(), body: "ajeno" },
        "community.useful": { routeId: routeB, postId: crypto.randomUUID(), on: true },
        "community.delete": { routeId: routeB, postId: crypto.randomUUID() },
        "community.report": { routeId: routeB, postId: crypto.randomUUID(), reason: "spam" },
        "community.pin": { routeId: routeB, postId: crypto.randomUUID(), pinned: true },
        "community.answer": { routeId: routeB, replyId: crypto.randomUUID(), answer: true },
        "community.hide": { routeId: routeB, postId: crypto.randomUUID(), hidden: true },
        // The operator's.
        "community.reports": {},
        "community.moderate": { postId: crypto.randomUUID(), decision: "hide" },
        "review.submit": {
          enrollmentId: enrollmentB,
          reviewId: REVIEW_ID,
          itemId: crypto.randomUUID(),
          rating: 3,
          at: 0,
          elapsedMs: 900,
        },
      };
      // These take no space's ids: each acts only on the actor's own account.
      const OWN = [
        "space.list",
        "enrollment.list",
        "connection.list",
        "connection.grant",
        "connection.revoke",
        // Following a space is open to anyone signed in: its count is public, never who.
        "community.follow",
        "community.block",
        "community.feed",
        "notification.list",
        "notification.read",
        "profile.get",
        "profile.update",
      ];
      const named = ACTION_NAMES.filter((name) => !OWN.includes(name));
      expect(Object.keys(inputs).sort()).toEqual([...named].sort());

      const before = await everyTable(db, [spaceA, spaceB], [a, b]);
      await actAs(db, a);
      const orm = drizzle(db, { casing: "snake_case" });
      const ctx = {
        actor: { via: "ui" as const, userId: a },
        repos: pgRepos(orm),
        tenancy: pgTenancy(orm),
        clock: { now: () => Date.now() },
        ids: { newId: () => crypto.randomUUID() },
      };
      for (const name of named) {
        const result = await runAction(ACTIONS, name, inputs[name], ctx);
        expect([name, result]).toEqual([
          name,
          { ok: false, code: "not_found", message: expect.any(String) },
        ]);
      }
      // The agent Worker's own (Platform STEP 20): B's enrollment and B's space do not exist for A.
      const entries = {
        "tutor.ask": { enrollmentId: enrollmentB, topic: 1, question: "¿Y esto?" },
        "image.generate": { spaceId: spaceB, prompt: "Un mapa" },
      };
      expect(Object.keys(entries).sort()).toEqual([...ENTRY_NAMES].sort());
      for (const [name, input] of Object.entries(entries)) {
        expect([name, await runAction(ENTRY_ACTIONS, name, input, ctx)]).toEqual([
          name,
          { ok: false, code: "not_found", message: expect.any(String) },
        ]);
      }
      // With A's own space, A sees A's rows and none of B's.
      expect(await runAction(ACTIONS, "space.get", { spaceId: spaceA }, ctx)).toMatchObject({
        ok: true,
        output: { id: spaceA },
      });
      expect(await runAction(ACTIONS, "route.list", { spaceId: spaceA }, ctx)).toMatchObject({
        ok: true,
        output: [{ id: routeA }],
      });
      await db.query("reset role");
      expect(await everyTable(db, [spaceA, spaceB], [a, b])).toEqual(before);
    });
  });

  it("review.submit: A naming B's enrollment gets not_found, and nothing is written", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const a = await newUser(db);
      const b = await newUser(db);
      const spaceA = await newSpace(db, "space-a");
      const spaceB = await newSpace(db, "space-b");
      await db.query(
        "insert into memberships (space_id, user_id, role) values ($1, $2, 'owner'), ($3, $4, 'owner')",
        [spaceA, a, spaceB, b],
      );
      const routeB = await newRoute(db, spaceB);
      await newVersion(db, spaceB, routeB, 1);
      const enrollmentB = await newEnrollment(db, spaceB, routeB, b);

      await actAs(db, a);
      const writes: string[] = [];
      const repos = pgRepos(drizzle(db, { casing: "snake_case" }));
      const ctx = {
        actor: { via: "ui" as const, userId: a },
        repos,
        tenancy: pgTenancy(drizzle(db, { casing: "snake_case" })),
        clock: { now: () => Date.now() },
        ids: { newId: () => crypto.randomUUID() },
      };
      const input = {
        enrollmentId: enrollmentB,
        reviewId: REVIEW_ID,
        itemId: crypto.randomUUID(),
        rating: 3,
        at: 0,
        elapsedMs: 900,
      };
      expect(await runAction(ACTIONS, "review.submit", input, ctx)).toEqual({
        ok: false,
        code: "not_found",
        message: "not found",
      });
      await db.query("reset role");
      const written = await db.query(
        "select count(*)::int as n from reviews where review_id = $1",
        [REVIEW_ID],
      );
      expect(written.rows[0]?.n).toBe(0);
      await actAs(db, a);

      // Naming their own space with B's row: an action that takes a spaceId, so the
      // input passes and runAction's space check is what refuses it.
      const touch = defineAction({
        name: "test.touch",
        kind: "mutation",
        description: "Names a space and an enrollment.",
        input: z.object({ spaceId: z.uuid(), enrollmentId: z.uuid() }),
        target: (given) => ({ kind: "enrollment", id: given.enrollmentId }),
        run: async () => {
          writes.push("touched");
        },
      });
      const allowAll = () => true;
      const registry = { "test.touch": touch };
      expect(
        await runAction(
          registry,
          "test.touch",
          { spaceId: spaceA, enrollmentId: enrollmentB },
          ctx,
          allowAll,
        ),
      ).toEqual({ ok: false, code: "not_found", message: "not found" });
      expect(
        await runAction(
          registry,
          "test.touch",
          { spaceId: spaceB, enrollmentId: enrollmentB },
          ctx,
          allowAll,
        ),
      ).toEqual({ ok: false, code: "not_found", message: "not found" });
      expect(writes).toEqual([]);
    });
  });

  it("finds the space and role for a row the actor may see", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const owner = await newUser(db);
      const space = await newSpace(db, "space-a");
      await db.query("insert into memberships (space_id, user_id, role) values ($1, $2, 'owner')", [
        space,
        owner,
      ]);
      const route = await newRoute(db, space);
      await actAs(db, owner);
      const tenancy = pgTenancy(drizzle(db, { casing: "snake_case" }));
      expect(await tenancy.scopeOf({ kind: "route", id: route }, owner)).toEqual({
        spaceId: space,
        role: "owner",
      });
      expect(await tenancy.scopeOf({ kind: "space", id: space }, owner)).toEqual({
        spaceId: space,
        role: "owner",
      });
      expect(await tenancy.scopeOf({ kind: "route", id: crypto.randomUUID() }, owner)).toBeNull();
      expect(await tenancy.scopeOf({ kind: "route", id: "not-a-uuid" }, owner)).toBeNull();
    });
  });

  it("finds a published route's space for the students enrolled in it, who cannot see the draft", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const [student, notEnrolled] = [await newUser(db), await newUser(db)];
      const space = await newSpace(db, "space-a");
      for (const userId of [student, notEnrolled]) {
        await db.query(
          "insert into memberships (space_id, user_id, role) values ($1, $2, 'student')",
          [space, userId],
        );
      }
      const route = await newRoute(db, space);
      await newVersion(db, space, route, 1);
      await newEnrollment(db, space, route, student);
      await actAs(db, student);
      const tenancy = pgTenancy(drizzle(db, { casing: "snake_case" }));
      expect(await tenancy.scopeOf({ kind: "route", id: route }, student)).toEqual({
        spaceId: space,
        role: "student",
      });
      // A student of the space reads only the versions of routes they study.
      await db.query("reset role");
      await actAs(db, notEnrolled);
      expect(await tenancy.scopeOf({ kind: "route", id: route }, notEnrolled)).toBeNull();
    });
  });
});
