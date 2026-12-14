import * as z from "zod";
import { DraftRevision, type Revision, RouteId, type Tool, tool } from "./tool";

// The tools that change or take out a block already in a draft, so an assistant fixes a lesson
// instead of piling a corrected copy next to the old one. Published versions keep what they had.

const Revised = z.strictObject({ draft_revision: z.int() });
const BlockId = z.uuid().describe("The block's id, from get_route.");

export const EDIT_TOOLS: Tool[] = [
  tool({
    name: "replace_block",
    scope: "routes:write",
    action: "block.replace",
    description:
      "Rewrite one block of a draft in place, keeping its place in the lesson. Send the whole block, as add_blocks takes it, with the same type; to change the type, remove it and add a new one.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    input: z.strictObject({
      route_id: RouteId,
      draft_revision: DraftRevision,
      block_id: BlockId,
      block: z.record(z.string(), z.unknown()),
    }),
    output: Revised,
    toAction: (input) => ({
      routeId: input.route_id,
      expectedRevision: input.draft_revision,
      blockId: input.block_id,
      block: input.block,
    }),
    toOutput: (output: Revision) => ({ draft_revision: output.revision }),
  }),
  tool({
    name: "remove_block",
    scope: "routes:write",
    action: "block.remove",
    description:
      "Take one block out of a draft. Students see the change only after publish_route; published versions keep it.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
    input: z.strictObject({
      route_id: RouteId,
      draft_revision: DraftRevision,
      block_id: BlockId,
    }),
    output: Revised,
    toAction: (input) => ({
      routeId: input.route_id,
      expectedRevision: input.draft_revision,
      blockId: input.block_id,
    }),
    toOutput: (output: Revision) => ({ draft_revision: output.revision }),
  }),
];
