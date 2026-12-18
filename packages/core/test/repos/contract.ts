import { describe, expect, it } from "vitest";
import { snapshotOf } from "../../src/content/snapshot";
import { newBlockId } from "../../src/ids";
import { review } from "../../src/learning/fsrs";
import { progressSummary } from "../../src/learning/progress";
import { NEW_CARD } from "../../src/learning/replay";
import type { RepoResult, Repos, RouteVersion } from "../../src/repos/ports";

// One contract suite for every implementation of the repositories (Platform STEP 2
// §4.4): the in-memory twin in core's tests, and Postgres in the API's, which runs
// it as lr_app with app.user_id set. It covers behaviour; tenancy is the
// two-tenant test's (§3.9).

export interface ContractFixture {
  spaceId: string;
  ownerId: string;
  /** A user with no role in the space yet. */
  learnerId: string;
  /**
   * The repositories, acting as this user. The last call wins: Postgres acts for
   * one user per transaction, so a test calls actAs again whenever the actor changes.
   */
  actAs(userId: string): Promise<Repos>;
}

/** Runs one test with a fresh fixture, and cleans up after it. */
export type WithFixture = (test: (fixture: ContractFixture) => Promise<void>) => Promise<void>;

const random = () => crypto.getRandomValues(new Uint8Array(10));
export const newId = () => newBlockId(Date.now(), random());

const ok = () => ({ ok: true, value: undefined });

function value<T>(result: RepoResult<T>): T {
  if (!result.ok) {
    throw new Error(`expected ok, got ${result.error}`);
  }
  return result.value;
}

const routeFields = (slug: string) => ({
  id: newId(),
  slug,
  title: { en: `Route ${slug}` },
  description: null,
  sourceLocale: "en" as const,
  access: "open" as const,
  pricing: "free" as const,
  topic: "otros" as const,
  level: "inicial" as const,
  priceMinor: null,
  currency: null,
});

const module = (position: string) => ({
  id: newId(),
  position,
  title: { en: `Module ${position}` },
});
const lesson = (moduleId: string, position: string) => ({
  id: newId(),
  moduleId,
  position,
  title: { en: `Lesson ${position}` },
});

const HASH = "a".repeat(64);

async function publish(
  repos: Repos,
  spaceId: string,
  routeId: string,
  version: number,
  userId: string,
) {
  const draft = value(await repos.routeDrafts.get(spaceId, routeId));
  const entry: RouteVersion = {
    routeId,
    version,
    snapshot: snapshotOf(draft),
    contentHash: HASH,
    publishedByUserId: userId,
  };
  value(await repos.routeVersions.append(spaceId, entry));
  value(await repos.routeDrafts.markPublished(spaceId, routeId, version));
}

export function repositoryContract(name: string, withFixture: WithFixture) {
  describe(`the repository contract: ${name}`, () => {
    it("holds one active listing per route, and frees it on withdrawal", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("listed");
        value(await repos.routeDrafts.create(spaceId, fields));
        value(await repos.catalog.request(spaceId, fields.id));
        expect(await repos.catalog.request(spaceId, fields.id)).toEqual({
          ok: false,
          error: "conflict",
        });
        value(await repos.catalog.withdraw(spaceId, fields.id));
        expect(await repos.catalog.withdraw(spaceId, fields.id)).toEqual({
          ok: false,
          error: "not_found",
        });
        value(await repos.catalog.request(spaceId, fields.id));
      });
    });

    it("says with each of a space's routes where it stands with the catalog", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("stands");
        value(await repos.routeDrafts.create(spaceId, fields));
        const standing = async () =>
          (await repos.routeDrafts.list(spaceId)).find((route) => route.id === fields.id)?.listing;
        expect(await standing()).toBeNull();
        value(await repos.catalog.request(spaceId, fields.id));
        expect(await standing()).toBe("requested");
        // A withdrawn request stays as a record, and the route stands outside again.
        value(await repos.catalog.withdraw(spaceId, fields.id));
        expect(await standing()).toBeNull();
      });
    });

    it("lists only a user's own active enrollments, with a route's shape and no block", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const owner = await actAs(ownerId);
        const fields = routeFields("own-list");
        value(await owner.routeDrafts.create(spaceId, fields));
        const firstModule = { id: newId(), position: "V", title: { en: "One" } };
        value(await owner.routeDrafts.addModule(spaceId, fields.id, 0, firstModule));
        value(
          await owner.routeDrafts.addLesson(spaceId, fields.id, 1, lesson(firstModule.id, "V")),
        );
        await publish(owner, spaceId, fields.id, 1, ownerId);
        const learner = await actAs(learnerId);
        expect(await learner.enrollments.listOwn(learnerId)).toEqual({
          teaches: false,
          enrollments: [],
        });
        const { enrollmentId } = value(await learner.enrollments.enroll(fields.id));
        const { enrollments, teaches } = await learner.enrollments.listOwn(learnerId);
        expect(teaches).toBe(false);
        expect(enrollments).toEqual([
          expect.objectContaining({
            enrollmentId,
            routeId: fields.id,
            title: fields.title,
            lessonsPerModule: [1],
            completedLessons: 0,
          }),
        ]);
        const asOwner = await actAs(ownerId);
        expect((await asOwner.enrollments.listOwn(ownerId)).teaches).toBe(true);
      });
    });

    it("changes a creator's page, and only what it is given", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        value(await repos.spaces.update(spaceId, { tagline: { en: "Hello" } }));
        value(await repos.spaces.update(spaceId, { brandColor: "#123456" }));
        expect(value(await repos.spaces.get(spaceId))).toMatchObject({
          tagline: { en: "Hello" },
          brandColor: "#123456",
        });
      });
    });

    it("keeps a space's file once, sums its bytes, and shows it to nobody outside", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const repos = await actAs(ownerId);
        const file = { key: "a/x.png", kind: "asset", contentType: "image/png", bytes: 7 } as const;
        value(await repos.storedFiles.record(spaceId, file));
        value(await repos.storedFiles.record(spaceId, { ...file, bytes: 9 }));
        expect(await repos.storedFiles.usage(spaceId)).toBe(7);
        expect(await repos.storedFiles.has(spaceId, file.key)).toBe(true);
        const outsider = await actAs(learnerId);
        expect(await outsider.storedFiles.usage(spaceId)).toBe(0);
        expect(await outsider.storedFiles.has(spaceId, file.key)).toBe(false);
        expect(await outsider.storedFiles.record(spaceId, { ...file, key: "b" })).toEqual({
          ok: false,
          error: "not_found",
        });
      });
    });

    it("creates a route as an empty draft at revision 0, and refuses its slug twice", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("first");
        expect(await repos.routeDrafts.create(spaceId, fields)).toEqual({
          ok: true,
          value: { revision: 0 },
        });
        const draft = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(draft).toMatchObject({
          route: fields,
          modules: [],
          lessons: [],
          revision: 0,
          latestPublishedVersion: null,
        });
        expect(await repos.routeDrafts.create(spaceId, { ...routeFields("first") })).toEqual({
          ok: false,
          error: "conflict",
        });
      });
    });

    it("lists routes by slug, and orders content by position, byte by byte", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        for (const slug of ["b-route", "a-route", "c-route"]) {
          value(await repos.routeDrafts.create(spaceId, routeFields(slug)));
        }
        expect((await repos.routeDrafts.list(spaceId)).map((route) => route.slug)).toEqual([
          "a-route",
          "b-route",
          "c-route",
        ]);
        const fields = routeFields("ordered");
        let revision = value(await repos.routeDrafts.create(spaceId, fields)).revision;
        // "Z" sorts before "a" byte by byte, as core's keys expect.
        for (const position of ["a", "Z", "V"]) {
          revision = value(
            await repos.routeDrafts.addModule(spaceId, fields.id, revision, module(position)),
          ).revision;
        }
        const draft = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(draft.modules.map((entry) => entry.position)).toEqual(["V", "Z", "a"]);
        expect(draft.revision).toBe(3);
      });
    });

    it("refuses a taken position, a missing parent, and a membership twice", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("unique");
        value(await repos.routeDrafts.create(spaceId, fields));
        const first = module("V");
        const revision = value(
          await repos.routeDrafts.addModule(spaceId, fields.id, 0, first),
        ).revision;
        // A taken position is its own refusal, apart from a stale revision.
        expect(
          await repos.routeDrafts.addModule(spaceId, fields.id, revision, module("V")),
        ).toEqual({
          ok: false,
          error: "position_taken",
        });
        expect(
          await repos.routeDrafts.addLesson(spaceId, fields.id, revision, lesson(newId(), "V")),
        ).toEqual({
          ok: false,
          error: "not_found",
        });
        expect(await repos.routeDrafts.addModule(spaceId, newId(), 0, module("V"))).toEqual({
          ok: false,
          error: "not_found",
        });
        value(await repos.memberships.add(spaceId, { userId: learnerId, role: "assistant" }));
        expect(
          await repos.memberships.add(spaceId, { userId: learnerId, role: "student" }),
        ).toEqual({
          ok: false,
          error: "conflict",
        });
        expect(await repos.memberships.roleOf(spaceId, learnerId)).toBe("assistant");
      });
    });

    it("refuses an edit made on a stale revision: an agent and a person edit the same route", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("together");
        const read = value(await repos.routeDrafts.create(spaceId, fields)).revision;
        // Both read revision 0. The agent's edit lands first.
        const agentModule = module("G");
        value(await repos.routeDrafts.addModule(spaceId, fields.id, read, agentModule));
        const personModule = module("V");
        expect(await repos.routeDrafts.addModule(spaceId, fields.id, read, personModule)).toEqual({
          ok: false,
          error: "conflict",
        });
        // Nothing is lost: the agent's module stays, and the person retries on the new revision.
        const current = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(current.modules.map((entry) => entry.id)).toEqual([agentModule.id]);
        value(
          await repos.routeDrafts.addModule(spaceId, fields.id, current.revision, personModule),
        );
        const after = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(after.modules.map((entry) => entry.id)).toEqual([agentModule.id, personModule.id]);
      });
    });

    it("keeps versions immutable: a version is appended once, and reads back as written", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("versions");
        value(await repos.routeDrafts.create(spaceId, fields));
        await publish(repos, spaceId, fields.id, 1, ownerId);
        const first = value(await repos.routeVersions.get(spaceId, fields.id, 1));
        const changed = { ...first, contentHash: "b".repeat(64) };
        expect(await repos.routeVersions.append(spaceId, changed)).toEqual({
          ok: false,
          error: "conflict",
        });
        expect(value(await repos.routeVersions.get(spaceId, fields.id, 1))).toEqual(first);
        expect(await repos.routeVersions.get(spaceId, fields.id, 2)).toEqual({
          ok: false,
          error: "not_found",
        });
        expect(await repos.routeVersions.latest(spaceId, fields.id)).toBe(1);
        expect(await repos.routeVersions.latest(spaceId, newId())).toBeNull();
      });
    });

    it("leaves no version row when a publish throws halfway", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("halfway");
        value(await repos.routeDrafts.create(spaceId, fields));
        await expect(
          repos.transaction(async (unit) => {
            await publish(unit, spaceId, fields.id, 1, ownerId);
            throw new Error("the snapshot upload failed");
          }),
        ).rejects.toThrow("the snapshot upload failed");
        expect(await repos.routeVersions.get(spaceId, fields.id, 1)).toEqual({
          ok: false,
          error: "not_found",
        });
        expect(
          value(await repos.routeDrafts.get(spaceId, fields.id)).latestPublishedVersion,
        ).toBeNull();
      });
    });

    it("lists the items due by now, soonest first, and only the user's own in the space", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const owner = await actAs(ownerId);
        value(await owner.memberships.add(spaceId, { userId: learnerId, role: "student" }));
        const learner = await actAs(learnerId);
        const at = Date.UTC(2026, 11, 18);
        const [later, sooner, notYet, never] = [newId(), newId(), newId(), newId()];
        for (const [itemId, dueAt] of [
          [later, at - 1_000],
          [sooner, at - 5_000],
          [notYet, at + 60_000],
        ] as const) {
          const card = value(await learner.learning.lockCard(spaceId, learnerId, itemId));
          value(await learner.learning.saveCard(spaceId, learnerId, card.id, NEW_CARD, dueAt));
        }
        value(await learner.learning.lockCard(spaceId, learnerId, never));
        const items = [later, sooner, notYet, never];
        expect(await learner.learning.dueItems(spaceId, learnerId, items, at, 10)).toEqual([
          sooner,
          later,
        ]);
        expect(await learner.learning.dueItems(spaceId, learnerId, items, at, 1)).toEqual([sooner]);
        expect(await learner.learning.dueItems(spaceId, learnerId, [], at, 10)).toEqual([]);
        // Someone else's cards are not theirs to list.
        expect(await owner.learning.dueItems(spaceId, ownerId, items, at, 10)).toEqual([]);
      });
    });

    it("locks a card without ever resetting it, and gives a retried review its first result back", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const owner = await actAs(ownerId);
        value(await owner.memberships.add(spaceId, { userId: learnerId, role: "student" }));
        const learner = await actAs(learnerId);
        const itemId = newId();
        const at = Date.UTC(2026, 9, 28);
        const fresh = value(await learner.learning.lockCard(spaceId, learnerId, itemId));
        expect(fresh).toMatchObject({ card: NEW_CARD, dueAt: null });
        const first = review(NEW_CARD, 3, at);
        value(
          await learner.learning.saveCard(
            spaceId,
            learnerId,
            fresh.id,
            first.card,
            first.nextReviewAt,
          ),
        );
        // Locking it again finds the saved card, never a new one.
        expect(value(await learner.learning.lockCard(spaceId, learnerId, itemId))).toEqual({
          id: fresh.id,
          card: first.card,
          dueAt: first.nextReviewAt,
        });
        const entry = {
          reviewId: newId(),
          cardId: fresh.id,
          rating: 3,
          reviewedAt: at,
          elapsedMs: 900,
          stateBefore: NEW_CARD,
        };
        expect(value(await learner.reviews.append(spaceId, learnerId, entry))).toEqual({
          review: entry,
          duplicate: false,
        });
        // The retry carries another rating; the stored review wins.
        expect(
          value(await learner.reviews.append(spaceId, learnerId, { ...entry, rating: 1 })),
        ).toEqual({
          review: entry,
          duplicate: true,
        });
        expect(await learner.learning.card(spaceId, learnerId, itemId)).toEqual({
          id: fresh.id,
          card: first.card,
          dueAt: first.nextReviewAt,
        });
      });
    });

    it("frees an archived lesson's position for a new lesson", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("reused");
        let revision = value(await repos.routeDrafts.create(spaceId, fields)).revision;
        const m = module("V");
        revision = value(
          await repos.routeDrafts.addModule(spaceId, fields.id, revision, m),
        ).revision;
        const first = lesson(m.id, "V");
        revision = value(
          await repos.routeDrafts.addLesson(spaceId, fields.id, revision, first),
        ).revision;
        revision = value(
          await repos.routeDrafts.archiveLesson(spaceId, fields.id, revision, first.id),
        ).revision;
        const again = lesson(m.id, "V");
        value(await repos.routeDrafts.addLesson(spaceId, fields.id, revision, again));
        const draft = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(draft.lessons.map((entry) => entry.id)).toEqual([again.id]);
      });
    });

    it("changes one block's data, or takes it out, and finds no block in another route", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("blocks");
        let revision = value(await repos.routeDrafts.create(spaceId, fields)).revision;
        const m = module("V");
        revision = value(
          await repos.routeDrafts.addModule(spaceId, fields.id, revision, m),
        ).revision;
        const l = lesson(m.id, "V");
        revision = value(
          await repos.routeDrafts.addLesson(spaceId, fields.id, revision, l),
        ).revision;
        const block = {
          id: newId(),
          lessonId: l.id,
          position: "V",
          kind: "concept" as const,
          data: { body: { es: "Uno" } },
        };
        revision = value(
          await repos.routeDrafts.addBlock(spaceId, fields.id, revision, block),
        ).revision;
        const data = { body: { es: "Dos" } };
        revision = value(
          await repos.routeDrafts.setBlockData(spaceId, fields.id, revision, block.id, data),
        ).revision;
        expect(value(await repos.routeDrafts.get(spaceId, fields.id)).blocks[0]?.data).toEqual(
          data,
        );

        const other = routeFields("other-blocks");
        const otherRevision = value(await repos.routeDrafts.create(spaceId, other)).revision;
        expect(
          await repos.routeDrafts.archiveBlock(spaceId, other.id, otherRevision, block.id),
        ).toEqual({ ok: false, error: "not_found" });

        revision = value(
          await repos.routeDrafts.archiveBlock(spaceId, fields.id, revision, block.id),
        ).revision;
        expect(value(await repos.routeDrafts.get(spaceId, fields.id)).blocks).toEqual([]);
        expect(
          await repos.routeDrafts.setBlockData(spaceId, fields.id, revision, block.id, data),
        ).toEqual({ ok: false, error: "not_found" });
      });
    });

    it("locks a draft at the revision its caller read, and refuses a stale one", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("locked");
        value(await repos.routeDrafts.create(spaceId, fields));
        expect(await repos.routeDrafts.lockDraft(spaceId, fields.id, 0)).toEqual(ok());
        value(await repos.routeDrafts.addModule(spaceId, fields.id, 0, module("V")));
        expect(await repos.routeDrafts.lockDraft(spaceId, fields.id, 0)).toEqual({
          ok: false,
          error: "conflict",
        });
        expect(await repos.routeDrafts.lockDraft(spaceId, newId(), 1)).toEqual({
          ok: false,
          error: "not_found",
        });
      });
    });

    it("hands out drafts that a caller may change without changing the store", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("copied");
        value(await repos.routeDrafts.create(spaceId, fields));
        value(await repos.routeDrafts.addModule(spaceId, fields.id, 0, module("V")));
        const read = value(await repos.routeDrafts.get(spaceId, fields.id));
        read.modules.push(module("W"));
        read.route.title.en = "Changed";
        const again = value(await repos.routeDrafts.get(spaceId, fields.id));
        expect(again.modules).toHaveLength(1);
        expect(again.route.title).toEqual({ en: "Route copied" });
      });
    });

    it("marks a version published only once, and only forward", async () => {
      await withFixture(async ({ spaceId, ownerId, actAs }) => {
        const repos = await actAs(ownerId);
        const fields = routeFields("forward");
        value(await repos.routeDrafts.create(spaceId, fields));
        await publish(repos, spaceId, fields.id, 1, ownerId);
        expect(await repos.routeDrafts.markPublished(spaceId, fields.id, 1)).toEqual({
          ok: false,
          error: "not_found",
        });
      });
    });

    it("refuses a review of a card that is not the user's, and a log entry from outside the space", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const owner = await actAs(ownerId);
        const card = value(await owner.learning.lockCard(spaceId, ownerId, newId()));
        value(await owner.memberships.add(spaceId, { userId: learnerId, role: "student" }));
        const learner = await actAs(learnerId);
        const entry = {
          reviewId: newId(),
          cardId: card.id,
          rating: 3,
          reviewedAt: Date.UTC(2026, 9, 28),
          elapsedMs: 900,
          stateBefore: NEW_CARD,
        };
        expect(await learner.reviews.append(spaceId, learnerId, entry)).toEqual({
          ok: false,
          error: "not_found",
        });
        const logEntry = {
          actorUserId: learnerId,
          actorVia: "ui" as const,
          agentRunId: null,
          action: "review.submit",
          input: {},
          outcome: "ok",
          routeRevision: null,
        };
        expect(await learner.actionLog.append(spaceId, logEntry)).toEqual(ok());
        expect(await learner.actionLog.append(newId(), logEntry)).toEqual({
          ok: false,
          error: "not_found",
        });
      });
    });

    it("upgrades an enrollment: progress on a removed lesson is kept but not counted", async () => {
      await withFixture(async ({ spaceId, ownerId, learnerId, actAs }) => {
        const owner = await actAs(ownerId);
        const fields = routeFields("upgrade");
        let revision = value(await owner.routeDrafts.create(spaceId, fields)).revision;
        const m = module("V");
        revision = value(
          await owner.routeDrafts.addModule(spaceId, fields.id, revision, m),
        ).revision;
        const kept = lesson(m.id, "G");
        const removed = lesson(m.id, "V");
        revision = value(
          await owner.routeDrafts.addLesson(spaceId, fields.id, revision, kept),
        ).revision;
        revision = value(
          await owner.routeDrafts.addLesson(spaceId, fields.id, revision, removed),
        ).revision;
        await publish(owner, spaceId, fields.id, 1, ownerId);

        const learner = await actAs(learnerId);
        const { enrollmentId } = value(await learner.enrollments.enroll(fields.id));
        expect(value(await learner.enrollments.get(spaceId, enrollmentId))).toMatchObject({
          routeId: fields.id,
          userId: learnerId,
          pinnedVersion: 1,
          status: "active",
        });
        for (const lessonId of [kept.id, removed.id]) {
          value(
            await learner.learning.saveProgress(spaceId, learnerId, {
              enrollmentId,
              lessonId,
              status: "completed",
              completedAt: Date.UTC(2026, 9, 28),
              blocks: [],
            }),
          );
        }

        // Version 2 removes one lesson and adds another.
        const author = await actAs(ownerId);
        const draft = value(await author.routeDrafts.get(spaceId, fields.id));
        revision = value(
          await author.routeDrafts.archiveLesson(spaceId, fields.id, draft.revision, removed.id),
        ).revision;
        const added = lesson(m.id, "k");
        value(await author.routeDrafts.addLesson(spaceId, fields.id, revision, added));
        await publish(author, spaceId, fields.id, 2, ownerId);

        // Only the student moves their own enrollment, and only forward.
        expect(await author.enrollments.upgrade(spaceId, enrollmentId)).toEqual({
          ok: false,
          error: "not_found",
        });
        const student = await actAs(learnerId);
        // The list says a newer version is out, until the enrollment moves to it.
        expect((await student.enrollments.listOwn(learnerId)).enrollments[0]?.hasUpdate).toBe(true);
        expect(value(await student.enrollments.upgrade(spaceId, enrollmentId))).toEqual({
          pinnedVersion: 2,
        });
        const pinned = value(await student.enrollments.get(spaceId, enrollmentId));
        const version = value(
          await student.routeVersions.get(spaceId, fields.id, pinned.pinnedVersion),
        );
        const progress = await student.learning.progress(spaceId, enrollmentId);
        expect(progress.map((record) => record.lessonId).sort()).toEqual(
          [kept.id, removed.id].sort(),
        );
        expect(version.snapshot.lessons.map((entry) => entry.id)).toEqual([kept.id, added.id]);
        expect(progressSummary(version.snapshot, progress)).toEqual({
          completed: 1,
          total: 2,
          uncounted: 1,
        });
        const { enrollments: mine } = await student.enrollments.listOwn(learnerId);
        expect(mine[0]?.completedLessons).toBe(1);
        expect(mine[0]?.hasUpdate).toBe(false);
      });
    });
  });
}
