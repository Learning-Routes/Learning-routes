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
