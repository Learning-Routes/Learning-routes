import type { z } from "zod";
import {
  adminOverview,
  applicationDecide,
  applicationInvite,
  catalogDecide,
  catalogFeature,
  catalogRequest,
  catalogWithdraw,
  invitationAccept,
} from "./catalog";
import {
  communityDelete,
  communityList,
  communityPost,
  communityReply,
  communityReport,
  communityUseful,
} from "./community";
import {
  communityAnswer,
  communityHide,
  communityModerate,
  communityPin,
  communityReports,
} from "./community-moderation";
import {
  communityBlock,
  communityFeed,
  communityFollow,
  notificationList,
  notificationRead,
  profileGet,
  profileUpdate,
} from "./community-self";
import { connectionGrant, connectionList, connectionRevoke } from "./connections";
import type { ActionDef, ActionResult } from "./define";
import {
  blockAdd,
  blockAddMany,
  blockRemove,
  blockReplace,
  lessonAdd,
  moduleAdd,
} from "./drafting";
import { enrollmentCreate, enrollmentList, enrollmentUpgrade, lessonRead } from "./enrollments";
import { routeImport, routePreview, routeUpload } from "./imports";
import type { ActionName } from "./names";
import { lessonAnswer, lessonFinish, lessonPlay } from "./player";
import { routePractice, routePracticeAnswer } from "./practice-draft";
import { reviewSubmit } from "./review";
import { reviewAnswer, reviewToday } from "./review-session";
import { enrollmentMap } from "./route-map";
import {
  routeCreate,
  routeGet,
  routeList,
  routePublish,
  routeSetPrice,
  routeUpdate,
} from "./routes";
import { membershipAdd, spaceCreate, spaceGet, spaceList, spaceUpdate } from "./spaces";
import { assetUpload, creationUpload } from "./uploads";

// Every action the platform has. `satisfies` holds it to ACTION_NAMES: a name
// missing here, or an action not named there, does not compile.
export const ACTIONS = {
  "space.get": spaceGet,
  "space.update": spaceUpdate,
  "space.create": spaceCreate,
  "space.list": spaceList,
  "membership.add": membershipAdd,
  "route.create": routeCreate,
  "route.get": routeGet,
  "route.list": routeList,
  "module.add": moduleAdd,
  "lesson.add": lessonAdd,
  "block.add": blockAdd,
  "blocks.add": blockAddMany,
  "block.remove": blockRemove,
  "block.replace": blockReplace,
  "route.update": routeUpdate,
  "route.set_price": routeSetPrice,
  "route.import": routeImport,
  "route.upload": routeUpload,
  "route.preview": routePreview,
  "route.practice": routePractice,
  "route.practice_answer": routePracticeAnswer,
  "route.publish": routePublish,
  "creation.upload": creationUpload,
  "asset.upload": assetUpload,
  "enrollment.create": enrollmentCreate,
  "enrollment.upgrade": enrollmentUpgrade,
  "review.submit": reviewSubmit,
  "catalog.request": catalogRequest,
  "catalog.withdraw": catalogWithdraw,
  "catalog.decide": catalogDecide,
  "catalog.feature": catalogFeature,
  "admin.overview": adminOverview,
  "application.decide": applicationDecide,
  "application.invite": applicationInvite,
  "invitation.accept": invitationAccept,
  "enrollment.list": enrollmentList,
  "lesson.read": lessonRead,
  "enrollment.map": enrollmentMap,
  "lesson.play": lessonPlay,
  "lesson.answer": lessonAnswer,
  "lesson.finish": lessonFinish,
  "review.today": reviewToday,
  "review.answer": reviewAnswer,
  "connection.list": connectionList,
  "connection.grant": connectionGrant,
  "connection.revoke": connectionRevoke,
  "community.list": communityList,
  "community.post": communityPost,
  "community.reply": communityReply,
  "community.useful": communityUseful,
  "community.delete": communityDelete,
  "community.report": communityReport,
  "community.pin": communityPin,
  "community.answer": communityAnswer,
  "community.hide": communityHide,
  "community.reports": communityReports,
  "community.moderate": communityModerate,
  "community.follow": communityFollow,
  "community.block": communityBlock,
  "community.feed": communityFeed,
  "notification.list": notificationList,
  "notification.read": notificationRead,
  "profile.get": profileGet,
  "profile.update": profileUpdate,
} as const satisfies Record<ActionName, ActionDef>;

type Actions = typeof ACTIONS;
export type ActionInput<N extends ActionName> = z.input<Actions[N]["input"]>;
export type ActionOutput<N extends ActionName> = Awaited<ReturnType<Actions[N]["run"]>>;
export type ActionResponse<N extends ActionName> = ActionResult<ActionOutput<N>>;
