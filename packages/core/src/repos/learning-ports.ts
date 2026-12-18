import type { Progress } from "../domain";
import type { Card } from "../learning/fsrs";
import type { RepoResult } from "./repo-result";

// A learner's progress and review cards (Platform STEP 2 §2.11–§2.14), apart from ports.ts so that
// file stays short. ports.ts re-exports every name here.

export interface ProgressRecord {
  enrollmentId: string;
  lessonId: string;
  status: Progress["status"];
  completedAt: number | null;
  blocks: Progress["blocks"];
}

export interface StoredCard {
  id: string;
  card: Card;
  dueAt: number | null;
}

export interface Learning {
  /** An enrollment's progress, ordered by lesson id. */
  progress(spaceId: string, enrollmentId: string): Promise<ProgressRecord[]>;
  /** Holds an enrollment's progress until the transaction ends: two changes to it take turns,
      and the second reads what the first saved instead of dropping it. */
  lockProgress(spaceId: string, enrollmentId: string): Promise<void>;
  saveProgress(spaceId: string, userId: string, record: ProgressRecord): Promise<RepoResult<void>>;
  card(spaceId: string, userId: string, itemId: string): Promise<StoredCard | null>;
  /** The user's card for an item, locked until the transaction ends, so two reviews take turns.
      A missing card is made new, never reset; not_found when it is kept in another space. */
  lockCard(spaceId: string, userId: string, itemId: string): Promise<RepoResult<StoredCard>>;
  saveCard(
    spaceId: string,
    userId: string,
    cardId: string,
    card: Card,
    dueAt: number,
  ): Promise<RepoResult<void>>;
  /** Of these items, the ones whose card is due by now, soonest due first, at most limit. */
  dueItems(
    spaceId: string,
    userId: string,
    itemIds: readonly string[],
    now: number,
    limit: number,
  ): Promise<string[]>;
}
