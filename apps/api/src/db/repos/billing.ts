import { sql } from "drizzle-orm";
import type { Transaction } from "../with-db";

// What a verified Polar event writes (Platform STEP 26): the event once, and the grant it changes,
// through app.record_polar_event. drizzle binds every value.

export interface GrantRecord {
  buyer: string;
  kind: "route" | "plus";
  spaceId: string | null;
  routeId: string | null;
  status: "active" | "canceled" | "revoked";
  ref: string;
  endsAt: Date | null;
}

export function recordPolarEvent(
  tx: Transaction,
  eventId: string,
  type: string,
  change: GrantRecord | null,
) {
  return tx.execute(sql`select app.record_polar_event(${eventId}, ${type}, ${change?.buyer ?? null}::uuid,
    ${change?.kind ?? null}, ${change?.spaceId ?? null}::uuid, ${change?.routeId ?? null}::uuid,
    ${change?.status ?? null}, ${change?.ref ?? null},
    ${change?.endsAt?.toISOString() ?? null}::timestamptz)`);
}

export interface OwnPlus {
  status: "active" | "canceled";
  /** When access ends: null while it renews. */
  endsAt: string | null;
}

/**
 * The signed-in person's Plus, while it gives access: active, or canceled and not yet over. RLS
 * keeps the read to their own grants.
 */
export async function ownPlus(tx: Transaction): Promise<OwnPlus | null> {
  const rows = (
    await tx.execute(sql`select status, ends_at from access_grants
      where kind = 'plus' and (status = 'active' or (status = 'canceled' and ends_at > now()))
      order by (status = 'active') desc, ends_at desc nulls first
      limit 1`)
  ).rows as { status: OwnPlus["status"]; ends_at: Date | string | null }[];
  const [row] = rows;
  if (!row) {
    return null;
  }
  const endsAt = row.ends_at === null ? null : new Date(row.ends_at).toISOString();
  return { status: row.status, endsAt };
}
