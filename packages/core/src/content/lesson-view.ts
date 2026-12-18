import type { LocalizedText } from "../localized-text";
import type { Sale } from "../repos/enrollment-reading";
import { type MdNode, markdownTree } from "./markdown";
import type { Snapshot } from "./snapshot";

// A topic as a student reads it (docs/design/reference/vision/pages.html, "Un tema"): where it sits
// in the route, and its blocks. Paying arrives in Platform STEP 9: until then, what lies past the
// free first module of a paid route is locked, and never leaves the server.

export interface LessonBlock {
  id: string;
  kind: string;
  data: Record<string, unknown>;
  /** The Markdown fields, as trees by locale (Platform STEP 8 §1): the parser stays on the server. */
  md: Partial<Record<MarkdownField, Record<string, MdNode[]>>>;
  /** An interactive block's creation on the content host (Platform STEP 9 §3), as a path. */
  frame?: string;
}

/** Where a lesson is read: a published version (p) or its draft (d), in which space. */
export interface LessonPlace {
  spaceId: string;
  kind: "p" | "d";
  creator: LocalizedText;
  /** The reader paid for this route, or holds Plus (Platform STEP 26). */
  paid?: boolean;
  /** How the route is sold now; without it, the version's pricing and one free module. */
  sale?: Sale;
}

/** A paid route opens its first modules to everyone, and the rest to whoever paid. */
export function isModuleLocked(sale: Sale, moduleIndex: number, paid: boolean): boolean {
  return sale.pricing === "paid" && moduleIndex >= Math.max(1, sale.freeModules) && !paid;
}

/** How a version says it is sold, for a reader with no live answer (a draft's practice). */
export const saleOf = (snapshot: Snapshot, sale?: Sale): Sale =>
  sale ?? { pricing: snapshot.route.pricing, freeModules: 1 };

const MARKDOWN_FIELDS = ["body", "intro", "situation", "trailing_content"] as const;
type MarkdownField = (typeof MARKDOWN_FIELDS)[number];

function treesOf(data: Record<string, unknown>): LessonBlock["md"] {
  const md: LessonBlock["md"] = {};
  for (const field of MARKDOWN_FIELDS) {
    const text = data[field];
    if (text && typeof text === "object") {
      md[field] = Object.fromEntries(
        Object.entries(text as Record<string, string>).map(([locale, words]) => [
          locale,
          markdownTree(words),
        ]),
      );
    }
  }
  return md;
}

export interface LessonView {
  locked: boolean;
  /** Whose space it is: an interactive block says who made it. */
  creator: LocalizedText;
  routeTitle: LocalizedText;
  sourceLocale: string;
  title: LocalizedText;
  moduleNumber: number;
  moduleTitle: LocalizedText;
  topicInModule: number;
  topicsInModule: number;
  topicNumber: number;
  topicTotal: number;
  lessonsPerModule: number[];
  blocks: LessonBlock[];
  next: { number: number; title: LocalizedText } | null;
}

type Outline = Pick<Snapshot, "modules" | "lessons">;

/** The topics of a route in order: by module, then by place in it. */
function topicsInOrder(snapshot: Outline) {
  return snapshot.modules.flatMap((module, moduleIndex) =>
    snapshot.lessons
      .filter((lesson) => lesson.moduleId === module.id)
      .map((lesson) => ({ lesson, module, moduleIndex })),
  );
}

/** The topic with this number, from 1, or null when the route has no such topic. */
/** A block of the version as a lesson shows it: its Markdown parsed, a creation's path made. */
export function lessonBlockOf(
  snapshot: Snapshot,
  { id, kind, data }: Snapshot["blocks"][number],
  place: Pick<LessonPlace, "kind" | "spaceId">,
): LessonBlock {
  return {
    id,
    kind,
    data,
    md: treesOf(data),
    ...(kind === "interactive"
      ? { frame: `/${place.kind}/${place.spaceId}/${snapshot.route.id}/${data.creation}.html` }
      : {}),
  };
}

export function lessonView(
  snapshot: Snapshot,
  number: number,
  place: LessonPlace,
): LessonView | null {
  const topics = topicsInOrder(snapshot);
  const topic = topics[number - 1];
  if (topic === undefined) {
    return null;
  }
  const { lesson, module, moduleIndex } = topic;
  const locked = isModuleLocked(saleOf(snapshot, place.sale), moduleIndex, place.paid === true);
  const siblings = topics.filter((other) => other.moduleIndex === moduleIndex);
  const following = topics[number];
  return {
    locked,
    creator: place.creator,
    routeTitle: snapshot.route.title,
    sourceLocale: snapshot.route.sourceLocale,
    title: lesson.title,
    moduleNumber: moduleIndex + 1,
    moduleTitle: module.title,
    topicInModule: siblings.findIndex((other) => other.lesson.id === lesson.id) + 1,
    topicsInModule: siblings.length,
    topicNumber: number,
    topicTotal: topics.length,
    lessonsPerModule: snapshot.modules.map(
      (each) => snapshot.lessons.filter((other) => other.moduleId === each.id).length,
    ),
    blocks: locked
      ? []
      : snapshot.blocks
          .filter((block) => block.lessonId === lesson.id)
          .map((block) => lessonBlockOf(snapshot, block, place)),
    next: following ? { number: number + 1, title: following.lesson.title } : null,
  };
}

/** Where a student carries on: the first topic not finished, or the last once all are. */
export function placeInRoute(snapshot: Outline, completedIds: readonly string[]) {
  const topics = topicsInOrder(snapshot);
  const index = topics.findIndex(({ lesson }) => !completedIds.includes(lesson.id));
  const number = index === -1 ? topics.length : index + 1;
  return {
    number: Math.max(1, number),
    title: topics[number - 1]?.lesson.title ?? null,
    finished: topics.length > 0 && index === -1,
  };
}
