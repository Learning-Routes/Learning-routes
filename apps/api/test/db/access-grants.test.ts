import { drizzle } from "drizzle-orm/node-postgres";
import { describe, expect, it } from "vitest";
import { ownPlus } from "../../src/db/repos/billing";
import type { Transaction } from "../../src/db/with-db";
import { actAs, attempt, newUser, rolledBack, URLS } from "./connect";
import { newRoute, newSpace, newVersion } from "./fixtures";

// What was paid for (Platform STEP 26): written only by app.record_polar_event, once per event,
// and read by its own person alone.
const DENIED = /permission denied/;
const UNKNOWN_BUYER = /unknown buyer/;
const UNKNOWN_ROUTE = /unknown route/;
const RECORD = `select app.record_polar_event($1, $2, $3, $4, $5, $6, $7, $8, $9) as fresh`;

describe("access grants", () => {
  it("are written once per event, updated by a later one, and read only by their own person", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const space = await newSpace(db, "grants");
      const route = await newRoute(db, space);
      await newVersion(db, space, route, 1);
      await db.query("update routes set latest_published_version = 1 where id = $1", [route]);
      const buyer = await newUser(db);
      const other = await newUser(db);

      await actAs(db, null);
      const bought = ["evt_1", "order.paid", buyer, "route", space, route, "active", "ord_1", null];
      expect((await db.query(RECORD, bought)).rows[0].fresh).toBe(true);
      expect((await db.query(RECORD, bought)).rows[0].fresh).toBe(false);
      const plus = [
        "evt_2",
        "subscription.active",
        buyer,
        "plus",
        null,
        null,
        "active",
        "sub_1",
        null,
      ];
      expect((await db.query(RECORD, plus)).rows[0].fresh).toBe(true);
      const ends = new Date("2027-01-16T00:00:00Z");
      const canceled = [
        "evt_3",
        "subscription.canceled",
        buyer,
        "plus",
        null,
        null,
        "canceled",
        "sub_1",
        ends,
      ];
      expect((await db.query(RECORD, canceled)).rows[0].fresh).toBe(true);
      // Someone else's event cannot take over a grant by naming its reference.
      const stolen = [
        "evt_4",
        "subscription.updated",
        other,
        "plus",
        null,
        null,
        "active",
        "sub_1",
        null,
      ];
      await db.query(RECORD, stolen);
      // An event that opens nothing is still remembered.
      expect(
        (
          await db.query(RECORD, [
            "evt_5",
            "checkout.created",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
          ])
        ).rows[0].fresh,
      ).toBe(true);

      await db.query("reset role");
      await actAs(db, buyer);
      const mine = await db.query(
        "select kind, status, ends_at from access_grants order by kind desc",
      );
      expect(mine.rows).toEqual([
        { kind: "route", status: "active", ends_at: null },
        { kind: "plus", status: "canceled", ends_at: ends },
      ]);
      // The profile's plan: canceled, and open until it ends.
      const orm = drizzle(db, { casing: "snake_case" }) as unknown as Transaction;
      expect(await ownPlus(orm)).toEqual({ status: "canceled", endsAt: ends.toISOString() });
      expect(
        await attempt(
          db,
          "insert into access_grants (user_id, kind, status, polar_ref) values ($1, 'plus', 'active', 'x')",
          [buyer],
        ),
      ).toMatch(DENIED);
      expect(await attempt(db, "update access_grants set status = 'active'")).toMatch(DENIED);
      expect(await attempt(db, "select * from polar_events")).toMatch(DENIED);

      await db.query("reset role");
      await actAs(db, other);
      expect((await db.query("select count(*)::int as n from access_grants")).rows[0].n).toBe(0);
      expect(await ownPlus(orm)).toBeNull();
      await db.query("reset role");
      await actAs(db, null);
      expect((await db.query("select count(*)::int as n from access_grants")).rows[0].n).toBe(0);
    });
  });

  it("refuse a buyer or a route that does not exist", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const space = await newSpace(db, "grants");
      const draft = await newRoute(db, space);
      const buyer = await newUser(db);
      await actAs(db, null);
      const ghost = "01a1e5ee-0000-7000-8000-000000000000";
      expect(
        await attempt(db, RECORD, [
          "e1",
          "order.paid",
          ghost,
          "plus",
          null,
          null,
          "active",
          "o1",
          null,
        ]),
      ).toMatch(UNKNOWN_BUYER);
      // An unpublished route cannot be bought.
      expect(
        await attempt(db, RECORD, [
          "e2",
          "order.paid",
          buyer,
          "route",
          space,
          draft,
          "active",
          "o2",
          null,
        ]),
      ).toMatch(UNKNOWN_ROUTE);
    });
  });

  it("say how a published route is sold to a student who may not read routes", async () => {
    await rolledBack(URLS.migrator, async (db) => {
      const space = await newSpace(db, "sale");
      const route = await newRoute(db, space);
      const student = await newUser(db);
      await db.query("update routes set pricing = 'paid', free_modules = 4 where id = $1", [route]);
      const sale = "select pricing, free_modules from app.route_sale($1)";
      await actAs(db, student);
      expect((await db.query(sale, [route])).rows).toEqual([]);
      await db.query("reset role");
      await newVersion(db, space, route, 1);
      await db.query("update routes set latest_published_version = 1 where id = $1", [route]);
      await actAs(db, student);
      expect((await db.query(sale, [route])).rows).toEqual([{ pricing: "paid", free_modules: 4 }]);
      expect(await attempt(db, "select pricing from routes where id = $1", [route])).toBeNull();
      expect((await db.query("select count(*)::int as n from routes")).rows[0].n).toBe(0);
    });
  });
});
