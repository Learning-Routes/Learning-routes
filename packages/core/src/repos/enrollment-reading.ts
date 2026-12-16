import type { Snapshot } from "../content/snapshot";
import type { Enrollment } from "../domain";
import type { LocalizedText } from "../localized-text";

export interface EnrollmentRecord {
  id: string;
  spaceId: string;
  routeId: string;
  userId: string;
  pinnedVersion: number;
  status: Enrollment["status"];
}

export interface Sale {
  pricing: "free" | "paid";
  /** How many modules, from the first, a paid route opens to everyone. */
  freeModules: number;
}

/** An enrollment with what reading it takes, read in one query (Platform STEP 15). */
export interface EnrollmentReading {
  enrollment: EnrollmentRecord;
  snapshot: Snapshot;
  space: { name: LocalizedText; brandColor: string | null };
  /** Whether the enrollment's person holds an open purchase of this route, or Plus (Platform STEP 26). */
  paid: boolean;
  /** How the route is sold now, read live: a change needs no new version (Platform STEP 26). */
  sale: Sale;
}
