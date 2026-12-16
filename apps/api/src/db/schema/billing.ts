import { sql } from "drizzle-orm";
import { check, index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { createdAt, id, time, updatedAt } from "./columns";

// What a learner paid for (Platform STEP 26). Polar holds the money; these rows hold access, written
// only by app.record_polar_event from a verified webhook. A person reads only their own.

export const GRANT_KINDS = ["route", "plus"] as const;
export const GRANT_STATUSES = ["active", "canceled", "revoked"] as const;

export const accessGrants = pgTable(
  "access_grants",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text().$type<(typeof GRANT_KINDS)[number]>().notNull(),
    /** For a route grant: the route it opens and its space. Null for Plus. */
    spaceId: uuid(),
    routeId: uuid(),
    status: text().$type<(typeof GRANT_STATUSES)[number]>().notNull(),
    /** Polar's order (one-time) or subscription id: the one a later event names. */
    polarRef: text().notNull(),
    /** Until when a canceled subscription still opens; null for a one-time purchase. */
    endsAt: time(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("access_grants_polar_ref_key").on(t.polarRef),
    index("access_grants_user_id_idx").on(t.userId),
    check("access_grants_kind", sql`${t.kind} in ('route', 'plus')`),
    check("access_grants_status", sql`${t.status} in ('active', 'canceled', 'revoked')`),
    check(
      "access_grants_route",
      sql`(${t.kind} = 'route') = (${t.routeId} is not null and ${t.spaceId} is not null)`,
    ),
  ],
);

// Each webhook Polar sent, by its id, so a retry or a replay changes nothing.
export const polarEvents = pgTable("polar_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  receivedAt: createdAt(),
});
