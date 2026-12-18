// A lesson's interactive blocks, as addresses on the content host (Platform STEP 9 §3). A published
// creation's is public; a draft's is signed and short-lived, the same way the content host checks it
// (apps/content/src/signing.ts, and the vector both tests share).

import { base64url, hmacKey, hmacOf } from "./security/hmac";

/** Long enough to read a draft through; the content host refuses anything past an hour. */
const HALF_HOUR_S = 1800;
/** Only a creation's own path, as the content host reads it: nothing else gets signed. */
const FRAME = /^\/(p|d)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f]{64}\.html$/;

const signed = async (key: CryptoKey, path: string, expires: number) =>
  base64url(await hmacOf(key, `draft:${path}:${expires}`));

export const signatureOf = async (secret: string, path: string, expires: number) =>
  signed(await hmacKey(secret), path, expires);

type Frames = { blocks: { frame?: string }[] } | null | undefined;
type Signer = Pick<Env, "CONTENT_ORIGIN" | "CONTENT_SIGNING_SECRET">;
const HASH = /^[0-9a-f]{64}$/;

/**
 * A creation's thumbnail, at its signed address (Platform STEP 9 §4). The expiry is rounded to the
 * half hour, so a card's address stays the same, and cached, for that long: always under the hour
 * the content host allows.
 */
export async function thumbnailAddress(
  env: Signer,
  where: Thumbnail,
  nowS = Math.floor(Date.now() / 1000),
) {
  return thumbnailWith(await hmacKey(env.CONTENT_SIGNING_SECRET), env, where, nowS);
}

type Thumbnail = { spaceId: string; routeId: string; hash: string };

async function thumbnailWith(key: CryptoKey, env: Signer, where: Thumbnail, nowS: number) {
  const path = `/t/${where.spaceId}/${where.routeId}/${where.hash}.webp`;
  const expires = (Math.floor(nowS / HALF_HOUR_S) + 2) * HALF_HOUR_S;
  return `${env.CONTENT_ORIGIN}${path}?e=${expires}&s=${await signed(key, path, expires)}`;
}

type Draft = {
  spaceId: string;
  route: { id: string };
  blocks: { id: string; kind: string; data: Record<string, unknown> }[];
  thumbnails?: Record<string, string>;
};

/** route.get, for the app: each interactive block's thumbnail, by block id. */
async function withThumbnails(env: Signer, draft: Draft, nowS: number) {
  draft.thumbnails = {};
  // One key for the whole route, made only when a block needs it.
  let key: Promise<CryptoKey> | undefined;
  for (const block of draft.blocks) {
    const hash = String(block.data.creation);
    if (block.kind === "interactive" && HASH.test(hash)) {
      const where = { spaceId: draft.spaceId, routeId: draft.route.id, hash };
      key ??= hmacKey(env.CONTENT_SIGNING_SECRET);
      draft.thumbnails[block.id] = await thumbnailWith(await key, env, where, nowS);
    }
  }
}

/** Where an answer keeps its blocks' frames, by action; null when it keeps none. */
function framesOf(name: string, output: unknown): Frames | null {
  if (name === "lesson.read") {
    return output as Frames;
  }
  if (name === "lesson.play") {
    return { blocks: (output as { beats: { frame?: string }[] }).beats } as Frames;
  }
  if (name === "review.today") {
    return { blocks: (output as { view: { beats: { frame?: string }[] } }).view.beats } as Frames;
  }
  return name === "route.preview" ? (output as { view: Frames }).view : null;
}

/** The views of lesson.read, lesson.play, review.today and route.preview, with each frame a whole address. */
export async function withFrames(
  env: Signer,
  name: string,
  output: unknown,
  nowS = Math.floor(Date.now() / 1000),
) {
  if (name === "route.get") {
    await withThumbnails(env, output as Draft, nowS);
    return output;
  }
  const view = framesOf(name, output);
  let key: Promise<CryptoKey> | undefined;
  for (const block of view?.blocks ?? []) {
    if (block.frame !== undefined && !FRAME.test(block.frame)) {
      block.frame = undefined;
    } else if (block.frame?.startsWith("/d/")) {
      const expires = nowS + HALF_HOUR_S;
      key ??= hmacKey(env.CONTENT_SIGNING_SECRET);
      const signature = await signed(await key, block.frame, expires);
      block.frame = `${env.CONTENT_ORIGIN}${block.frame}?e=${expires}&s=${signature}`;
    } else if (block.frame) {
      block.frame = `${env.CONTENT_ORIGIN}${block.frame}`;
    }
  }
  return output;
}
