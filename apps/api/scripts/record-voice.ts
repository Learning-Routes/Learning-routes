// Records what a published route says aloud and puts each recording in the voice bucket under the
// hash of what it says: the phrases its lessons speak (core's voice.ts), and every chapter of its
// explainers with the time of each character beside it (Platform STEP 24 §3). Whatever is already
// recorded is skipped, so a run costs only what is new; a route recorded twice costs nothing.
//
//   pnpm voice:record <space-slug>/<route-slug>            what it would record, and how many characters
//   ELEVENLABS_API_KEY=… ELEVENLABS_VOICE_ID=… pnpm voice:record <space-slug>/<route-slug> --apply
//   … --apply --again                                      record again what is already there
//   … --draft                                              what the draft says, so a preview is heard
//                                                          before it is published
//   … --phrases or --chapters                              only that part, with --again too
//
// ELEVENLABS_PHRASE_VOICE_ID, when set, says the phrases a learner repeats in their own language's
// voice (a native speaker of the language being learned), while ELEVENLABS_VOICE_ID tells the
// explainers in the learner's language.
//
// The key is read from the environment, never an argument, so it stays out of shell history.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { explainerNarrations } from "@learning-routes/core/content/explainer-voice";
import { voicedPhrases, voicePath } from "@learning-routes/core/voice";
import pg from "pg";

const LOCAL = "postgres://lr_migrator:local-only-migrator@localhost:54318/learning_routes";
const BUCKET = "learning-routes-voice";
const MODEL = "eleven_multilingual_v2";
const API = "https://api.elevenlabs.io/v1/text-to-speech";

type Blocks = Parameters<typeof voicedPhrases>[0];

/** One thing to record: a phrase as sound alone, or a chapter with its alignment. */
interface Take {
  lang: string;
  text: string;
  path: string;
  timed: boolean;
}

const PUBLISHED = `select version.snapshot -> 'blocks' as blocks
     from routes
     join spaces on spaces.id = routes.space_id
     join route_versions as version
       on version.route_id = routes.id and version.version = routes.latest_published_version
    where spaces.slug = $1 and routes.slug = $2 and routes.archived_at is null`;

// The draft's live blocks, in the snapshot's shape: kind and data.
const DRAFT = `select coalesce(jsonb_agg(jsonb_build_object('kind', blocks.kind, 'data', blocks.data)), '[]') as blocks
     from blocks
     join lessons on lessons.id = blocks.lesson_id and lessons.archived_at is null
     join routes on routes.id = lessons.route_id and routes.archived_at is null
     join spaces on spaces.id = routes.space_id
    where spaces.slug = $1 and routes.slug = $2 and blocks.archived_at is null`;

async function blocksOf(name: string, draft: boolean): Promise<Blocks> {
  const [spaceSlug = "", routeSlug = ""] = name.split("/");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL_MIGRATOR ?? LOCAL });
  await client.connect();
  try {
    await client.query("set default_transaction_read_only = on");
    const { rows } = await client.query<{ blocks: Blocks }>(draft ? DRAFT : PUBLISHED, [
      spaceSlug,
      routeSlug,
    ]);
    const blocks = rows[0]?.blocks;
    if (blocks === undefined || (draft && blocks.length === 0)) {
      throw new Error(`no ${draft ? "draft" : "published"} route named ${name}`);
    }
    return blocks;
  } finally {
    await client.end();
  }
}

async function recorded(origin: string, path: string): Promise<boolean> {
  const answer = await fetch(`${origin}${path}`, { method: "HEAD" });
  return answer.ok;
}

/** A phrase as sound, in its language. */
async function record(take: Take, key: string, voiceId: string): Promise<Uint8Array> {
  const answer = await fetch(`${API}/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text: take.text,
      model_id: MODEL,
      language_code: take.lang.slice(0, 2).toLowerCase(),
    }),
  });
  if (!answer.ok) {
    throw new Error(`the voice service answered ${answer.status} for "${take.text}"`);
  }
  return new Uint8Array(await answer.arrayBuffer());
}

/**
 * A chapter as sound and the time of each character. No language is forced: a chapter is told in
 * the reader's language with the words it teaches inside, and each should sound like itself.
 */
async function recordTimed(
  take: Take,
  key: string,
  voiceId: string,
): Promise<{ audio: Uint8Array; alignment: unknown }> {
  const answer = await fetch(`${API}/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text: take.text, model_id: MODEL }),
  });
  if (!answer.ok) {
    throw new Error(`the voice service answered ${answer.status} for a chapter of ${take.lang}`);
  }
  const body = (await answer.json()) as {
    audio_base64: string;
    alignment: { characters: string[] } | null;
  };
  if (body.alignment?.characters.join("") !== take.text) {
    // The player times from an alignment only when it spells the chapter's words exactly.
    console.log(JSON.stringify({ warning: "alignment differs from the text", lang: take.lang }));
  }
  return { audio: Buffer.from(body.audio_base64, "base64"), alignment: body.alignment };
}

function put(folder: string, path: string, bytes: Uint8Array | string, type: string) {
  const name = path.replace("/voz/", "");
  const file = join(folder, name);
  writeFileSync(file, bytes);
  execFileSync(
    "pnpm",
    [
      "exec",
      "wrangler",
      "r2",
      "object",
      "put",
      `${BUCKET}/${name}`,
      "--file",
      file,
      "--content-type",
      type,
      "--remote",
    ],
    { stdio: "ignore" },
  );
}

async function takesOf(blocks: Blocks): Promise<Take[]> {
  const phrases = voicedPhrases(blocks).map((phrase) => ({ ...phrase, timed: false }));
  const chapters = explainerNarrations(blocks).map(({ lang, text }) => ({
    lang,
    text,
    timed: true,
  }));
  return Promise.all(
    [...phrases, ...chapters].map(async (take) => ({
      ...take,
      path: await voicePath(take.lang, take.text),
    })),
  );
}

const words = process.argv.slice(2);
const name = words.find((word) => !word.startsWith("--")) ?? "";
if (!name.includes("/")) {
  throw new Error(
    "usage: voice:record <space-slug>/<route-slug> [--draft] [--apply] [--again] [--phrases|--chapters]",
  );
}
const origin = process.env.VOICE_ORIGIN ?? "https://lr.learningroutes.com";
const part = words.includes("--phrases") ? false : words.includes("--chapters") ? true : null;
const takes = (await takesOf(await blocksOf(name, words.includes("--draft")))).filter(
  (take) => part === null || take.timed === part,
);
const todo: Take[] = [];
for (const take of takes) {
  // A chapter counts as recorded once its alignment is there: the sound alone cannot be timed.
  const marker = take.timed ? take.path.replace(".mp3", ".json") : take.path;
  if (words.includes("--again") || !(await recorded(origin, marker))) {
    todo.push(take);
  }
}
const summary = {
  route: name,
  phrases: takes.filter((take) => !take.timed).length,
  chapters: takes.filter((take) => take.timed).length,
  to_record: todo.length,
  characters: todo.reduce((sum, take) => sum + take.text.length, 0),
};
if (!words.includes("--apply")) {
  console.log(JSON.stringify({ message: "rehearsal", ...summary }));
} else {
  const key = process.env.ELEVENLABS_API_KEY ?? "";
  const voiceId = process.env.ELEVENLABS_VOICE_ID ?? "";
  if (key === "" || voiceId === "") {
    throw new Error("set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID");
  }
  const phraseVoiceId = process.env.ELEVENLABS_PHRASE_VOICE_ID || voiceId;
  const folder = mkdtempSync(join(tmpdir(), "voice-"));
  try {
    for (const take of todo) {
      if (take.timed) {
        const { audio, alignment } = await recordTimed(take, key, voiceId);
        put(folder, take.path, audio, "audio/mpeg");
        put(
          folder,
          take.path.replace(".mp3", ".json"),
          JSON.stringify(alignment),
          "application/json",
        );
      } else {
        put(folder, take.path, await record(take, key, phraseVoiceId), "audio/mpeg");
      }
      console.log(
        JSON.stringify({ recorded: take.timed ? `a chapter in ${take.lang}` : take.text }),
      );
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  console.log(JSON.stringify({ message: "recorded", ...summary }));
}
