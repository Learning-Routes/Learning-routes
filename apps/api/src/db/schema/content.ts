import { BLOCK_TYPES, type BlockTypeName } from "@learning-routes/core/blocks/types";
import {
  ROUTE_LEVELS,
  ROUTE_TOPICS,
  type RouteLevel,
  type RouteTopic,
} from "@learning-routes/core/copy/route-facts";
import { Route } from "@learning-routes/core/domain";
import type { Locale, LocalizedText } from "@learning-routes/core/localized-text";
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { archivedAt, createdAt, id, oneOf, time, updatedAt } from "./columns";
import { spaces } from "./tenancy";

// Content (Platform STEP 2 §2.6–§2.9): the mutable draft of a route. Every row
// carries its space; each child names its parent together with that space, so a
// child's space can never disagree with its parent's. Content is archived, never
// deleted: foreign keys into routes restrict. Ids never change, so a published
// snapshot copies them verbatim.

/** A fractional position key from core's keyBetween, compared byte by byte. */
const position = customType<{ data: string }>({ dataType: () => 'text collate "C"' });

export const routes = pgTable(
  "routes",
  {
    id: id(),
    spaceId: uuid()
      .notNull()
      .references(() => spaces.id),
    slug: text().notNull(),
    title: jsonb().$type<LocalizedText>().notNull(),
    description: jsonb().$type<LocalizedText>(),
    sourceLocale: text().$type<Locale>().notNull(),
    access: text().$type<Route["access"]>().notNull(),
    pricing: text().$type<Route["pricing"]>().notNull(),
    topic: text().$type<RouteTopic>().notNull().default("otros"),
    level: text().$type<RouteLevel>().notNull().default("inicial"),
    // The route's one-time price; null means not for sale yet. Module 1 is always free.
    priceMinor: bigint({ mode: "number" }),
    // How many modules, from the first, a paid route opens to everyone (Platform STEP 26). Read
    // live, not from a version, so changing it needs no new version.
    freeModules: smallint().notNull().default(1),
    currency: text(),
    // Bumped on every draft change; an edit names the revision it read (§4.3).
    draftRevision: bigint({ mode: "number" }).notNull().default(0),
    latestPublishedVersion: integer(),
    // Provenance, not a relationship: no foreign key, so a fork can outlive its source.
    forkedFromSpaceId: uuid(),
    forkedFromRouteId: uuid(),
    forkedFromVersion: integer(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: archivedAt(),
  },
  (t) => [
    unique("routes_space_id_slug_key").on(t.spaceId, t.slug),
    unique("routes_id_space_id_key").on(t.id, t.spaceId),
    check(
      "routes_title_localized",
      sql`app.is_localized(${t.title}) and ${t.title} ? ${t.sourceLocale}`,
    ),
    check("routes_description_localized", sql`app.is_localized(${t.description})`),
    check("routes_source_locale", sql`app.is_locale_list(array[${t.sourceLocale}])`),
    check("routes_access", sql`${t.access} in (${oneOf(Route.shape.access.options)})`),
    check("routes_pricing", sql`${t.pricing} in (${oneOf(Route.shape.pricing.options)})`),
    check("routes_free_modules", sql`${t.freeModules} between 1 and 1000`),
    check("routes_topic", sql`${t.topic} in (${oneOf(ROUTE_TOPICS)})`),
    check("routes_level", sql`${t.level} in (${oneOf(ROUTE_LEVELS)})`),
    check(
      "routes_price",
      sql`(${t.priceMinor} is null and ${t.currency} is null) or (${t.priceMinor} >= 0 and ${t.currency} ~ '^[A-Z]{3}$')`,
    ),
  ],
);

export const modules = pgTable(
  "modules",
  {
    id: id(),
    spaceId: uuid().notNull(),
    routeId: uuid().notNull(),
    position: position().notNull(),
    title: jsonb().$type<LocalizedText>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: archivedAt(),
  },
  (t) => [
    foreignKey({
      name: "modules_route_id_fkey",
      columns: [t.routeId, t.spaceId],
      foreignColumns: [routes.id, routes.spaceId],
    }).onDelete("restrict"),
    // Unique among live siblings only: archiving a child frees its key.
    uniqueIndex("modules_route_id_position_key")
      .on(t.routeId, t.position)
      .where(sql`${t.archivedAt} is null`),
    unique("modules_id_route_id_space_id_key").on(t.id, t.routeId, t.spaceId),
    check("modules_title_localized", sql`app.is_localized(${t.title})`),
  ],
);

export const lessons = pgTable(
  "lessons",
  {
    id: id(),
    spaceId: uuid().notNull(),
    routeId: uuid().notNull(),
    moduleId: uuid().notNull(),
    position: position().notNull(),
    title: jsonb().$type<LocalizedText>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: archivedAt(),
  },
  (t) => [
    // A lesson's route and space are its module's.
    foreignKey({
      name: "lessons_module_id_fkey",
      columns: [t.moduleId, t.routeId, t.spaceId],
      foreignColumns: [modules.id, modules.routeId, modules.spaceId],
    }).onDelete("restrict"),
    // Unique among live siblings only: archiving a child frees its key.
    uniqueIndex("lessons_module_id_position_key")
      .on(t.moduleId, t.position)
      .where(sql`${t.archivedAt} is null`),
    // A route's lessons in order, for snapshots and progress.
    index("lessons_route_id_module_id_position_idx").on(t.routeId, t.moduleId, t.position),
    unique("lessons_id_space_id_key").on(t.id, t.spaceId),
    unique("lessons_id_route_id_space_id_key").on(t.id, t.routeId, t.spaceId),
    check("lessons_title_localized", sql`app.is_localized(${t.title})`),
  ],
);

export const blocks = pgTable(
  "blocks",
  {
    id: id(),
    spaceId: uuid().notNull(),
    lessonId: uuid().notNull(),
    position: position().notNull(),
    kind: text().$type<BlockTypeName>().notNull(),
    // Validated by core's Block schema before every write.
    data: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: archivedAt(),
  },
  (t) => [
    foreignKey({
      name: "blocks_lesson_id_fkey",
      columns: [t.lessonId, t.spaceId],
      foreignColumns: [lessons.id, lessons.spaceId],
    }).onDelete("restrict"),
    // Unique among live siblings only: archiving a child frees its key.
    uniqueIndex("blocks_lesson_id_position_key")
      .on(t.lessonId, t.position)
      .where(sql`${t.archivedAt} is null`),
    // Every read of a lesson's blocks, archived ones included.
    index("blocks_lesson_id_position_idx").on(t.lessonId, t.position),
    check("blocks_kind", sql`${t.kind} in (${oneOf(BLOCK_TYPES)})`),
    check("blocks_data_object", sql`jsonb_typeof(${t.data}) = 'object'`),
  ],
);

// Both lessons belong to the named route. core refuses a cycle (createsCycle)
// before the insert.
export const lessonPrerequisites = pgTable(
  "lesson_prerequisites",
  {
    spaceId: uuid().notNull(),
    routeId: uuid().notNull(),
    lessonId: uuid().notNull(),
    requiresLessonId: uuid().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.lessonId, t.requiresLessonId] }),
    index("lesson_prerequisites_route_id_idx").on(t.routeId),
    foreignKey({
      name: "lesson_prerequisites_route_id_fkey",
      columns: [t.routeId, t.spaceId],
      foreignColumns: [routes.id, routes.spaceId],
    }).onDelete("restrict"),
    foreignKey({
      name: "lesson_prerequisites_lesson_id_fkey",
      columns: [t.lessonId, t.routeId, t.spaceId],
      foreignColumns: [lessons.id, lessons.routeId, lessons.spaceId],
    }).onDelete("restrict"),
    foreignKey({
      name: "lesson_prerequisites_requires_lesson_id_fkey",
      columns: [t.requiresLessonId, t.routeId, t.spaceId],
      foreignColumns: [lessons.id, lessons.routeId, lessons.spaceId],
    }).onDelete("restrict"),
    check("lesson_prerequisites_not_itself", sql`${t.lessonId} <> ${t.requiresLessonId}`),
  ],
);

// What a space keeps on the content host (Platform STEP 9 §2): a creation or an asset, named
// by its key in R2, which carries the file's SHA-256. Kept once, never changed: the quota
// sums it.
export const storedFiles = pgTable(
  "stored_files",
  {
    id: id(),
    spaceId: uuid()
      .notNull()
      .references(() => spaces.id, { onDelete: "restrict" }),
    key: text().notNull(),
    kind: text().$type<"creation" | "asset">().notNull(),
    contentType: text().notNull(),
    bytes: bigint({ mode: "number" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("stored_files_space_id_key_key").on(t.spaceId, t.key),
    check("stored_files_kind", sql`${t.kind} in ('creation', 'asset')`),
    check("stored_files_bytes_positive", sql`${t.bytes} > 0`),
  ],
);

// Route images (Platform STEP 20 §B): one row per image a creator asked for, for the month's limit
// and what it used. Never what was asked for. There is no AI balance yet: nobody is charged.
export const imageGenerations = pgTable(
  "image_generations",
  {
    id: id(),
    spaceId: uuid()
      .notNull()
      .references(() => spaces.id, { onDelete: "restrict" }),
    userId: uuid().notNull(),
    askedAt: time().notNull(),
    model: text(),
    promptTokens: integer(),
    completionTokens: integer(),
    /** null until made, and when OpenRouter reported no cost. */
    costMicrocents: bigint({ mode: "number" }),
    /** The asset the image became. */
    assetKey: text(),
    madeAt: time(),
  },
  (t) => [
    index("image_generations_user_id_asked_at_idx").on(t.userId, t.askedAt),
    check(
      "image_generations_usage",
      sql`coalesce(${t.promptTokens} >= 0 and ${t.completionTokens} >= 0 and ${t.costMicrocents} >= 0, true)`,
    ),
  ],
);
