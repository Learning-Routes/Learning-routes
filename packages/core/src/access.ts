import type { ActorKind } from "./actions/actor";
import type { ActionName, EntryName } from "./actions/names";
import type { SpaceRole } from "./domain";

// Who may do what, the first fence (Platform STEP 2 §3.1). Each action lists, per
// role in the space, the ways in it may be called. A role or a way missing from a
// row is refused. The second fence, row-level security in Postgres, holds the same
// lines without relying on this one.
//
// - An owner does everything in their space.
// - A coeditor edits routes and content, but not memberships or pricing.
// - An assistant reads routes and their students' progress.
// - A student reads published versions they are enrolled in, and writes only their
//   own progress and reviews.
// - Memberships and pricing change only through the app (via "ui"), never an agent.
// - The platform operator belongs to no space, and has only the admin actions, through
//   the app only (Platform STEP 4 §2.5).

type Row = Partial<Record<SpaceRole | "operator", readonly ActorKind[]>>;

const ANY_WAY = ["ui", "mcp", "agent"] as const;

const EVERYONE = {
  owner: ANY_WAY,
  coeditor: ANY_WAY,
  assistant: ANY_WAY,
  student: ANY_WAY,
} as const;
const STAFF = { owner: ANY_WAY, coeditor: ANY_WAY, assistant: ANY_WAY } as const;
const EDITORS = { owner: ANY_WAY, coeditor: ANY_WAY } as const;
const COMMUNITY = { owner: ["ui"], coeditor: ["ui"], student: ["ui"] } as const;

export const PERMISSIONS = {
  // A person's own connections, in the app. "student" is how an action for oneself is asked.
  // The spaces one teaches in: asked for oneself, and it shows nothing else.
  "space.list": { student: ["ui", "mcp"] },
  "connection.list": { student: ["ui"] },
  "connection.grant": { student: ["ui"] },
  "connection.revoke": { student: ["ui"] },
  "space.get": EVERYONE,
  // What a creator's public page says: like pricing, set in the app, by an owner.
  "space.update": { owner: ["ui"] },
  // Memberships change only in the app, and only by an owner.
  "membership.add": { owner: ["ui"] },
  // route.create itself refuses a paid route from anywhere but the app.
  "route.create": EDITORS,
  "route.update": EDITORS,
  "route.set_price": { owner: ["ui"] },
  "route.import": EDITORS,
  "route.upload": EDITORS,
  "route.preview": STAFF,
  "route.practice": STAFF,
  "route.practice_answer": STAFF,
  "route.get": STAFF,
  "route.list": STAFF,
  "module.add": EDITORS,
  "lesson.add": EDITORS,
  "block.add": EDITORS,
  "blocks.add": EDITORS,
  "block.remove": EDITORS,
  "block.replace": EDITORS,
  "route.publish": EDITORS,
  "creation.upload": EDITORS,
  "asset.upload": EDITORS,
  // On the actor's own behalf, allowed as the student role it gives a newcomer.
  "enrollment.create": EVERYONE,
  // Each acts only on the actor's own enrollment.
  "enrollment.upgrade": EVERYONE,
  "review.submit": EVERYONE,
  // A listing is a public claim, like a price: an owner asks, in the app.
  "catalog.request": { owner: ["ui"] },
  "catalog.withdraw": { owner: ["ui"] },
  "catalog.decide": { operator: ["ui"] },
  "catalog.feature": { operator: ["ui"] },
  "admin.overview": { operator: ["ui"] },
  "application.decide": { operator: ["ui"] },
  "application.invite": { operator: ["ui"] },
  // Anyone with the link: the database checks it against the signed-in address.
  "invitation.accept": { student: ["ui"] },
  "space.create": { operator: ["ui"] },
  // Only ever the actor's own.
  "enrollment.list": EVERYONE,
  "lesson.read": EVERYONE,
  "enrollment.map": EVERYONE,
  // The player (Platform STEP 12): a learner, on their own enrollment only.
  "lesson.play": EVERYONE,
  "lesson.answer": EVERYONE,
  "lesson.finish": EVERYONE,
  // The day's review: a learner, on their own enrollment only, like the player.
  "review.today": EVERYONE,
  "review.answer": EVERYONE,
  // The learner's tutor (Platform STEP 20): in the app only, on one's own enrollment. Assistants
  // ask no model on a learner's behalf.
  "tutor.ask": { owner: ["ui"], coeditor: ["ui"], student: ["ui"] },
  // A route's images (Platform STEP 20): its creators, in the app or through their own MCP client.
  "image.generate": { owner: ["ui", "mcp"], coeditor: ["ui", "mcp"] },
  // A route's community (Platform STEP 17), in the app only: whoever is enrolled in the route
  // (a student of its space who cannot see the route gets not_found) and its creators.
  // Assistants read progress, not the community.
  "community.list": COMMUNITY,
  "community.post": COMMUNITY,
  "community.reply": COMMUNITY,
  "community.useful": COMMUNITY,
  "community.delete": COMMUNITY,
  "community.report": COMMUNITY,
  // Looking after it is the route's creators' alone.
  "community.pin": { owner: ["ui"], coeditor: ["ui"] },
  "community.answer": { owner: ["ui"], coeditor: ["ui"] },
  "community.hide": { owner: ["ui"], coeditor: ["ui"] },
  "community.reports": { operator: ["ui"] },
  "community.moderate": { operator: ["ui"] },
  // One's own: whom one follows and blocks, one's feed, notifications and name.
  "community.follow": { student: ["ui"] },
  "community.block": { student: ["ui"] },
  "community.feed": { student: ["ui"] },
  "notification.list": { student: ["ui"] },
  "notification.read": { student: ["ui"] },
  "profile.get": { student: ["ui"] },
  "profile.update": { student: ["ui"] },
} as const satisfies Record<ActionName | EntryName, Row>;

/** A creator is an owner or a coeditor: the roles that build (Platform STEP 14). */
export const isCreatorRole = (role: string | null | undefined): boolean =>
  role === "owner" || role === "coeditor";

/**
 * The actions only a creator may call: no learner, assistant or operator has a way in. To
 * anyone who is not a creator in the space, they answer creator_required (Platform STEP 14).
 */
export const CREATOR_ACTIONS: ReadonlySet<string> = new Set(
  Object.entries(PERMISSIONS as Record<string, Row>)
    .filter(([, row]) => Object.keys(row).every((role) => isCreatorRole(role)))
    .map(([name]) => name),
);

/** Whether a role in a space may call an action this way. */
export function can(role: SpaceRole | "operator", action: string, via: ActorKind): boolean {
  if (!Object.hasOwn(PERMISSIONS, action)) {
    return false;
  }
  const row: Row = PERMISSIONS[action as ActionName | EntryName];
  return row[role]?.includes(via) ?? false;
}
