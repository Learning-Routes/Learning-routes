import type { ExplainerChapter } from "@learning-routes/core/content/explainer";
import {
  type Alignment,
  chapterScript,
  chapterTimes,
} from "@learning-routes/core/content/explainer-timing";
import { narrationOf } from "@learning-routes/core/content/explainer-voice";
import { VOICE_PREFIX, voicePath } from "@learning-routes/core/voice";
import type { ChapterPlan } from "./explainer-clock";

// The chapters' recordings (Platform STEP 24 §3): found by what they say, the address the recording
// script writes. One question says which chapters are recorded; only those fetch their alignment.
// A chapter without one keeps its estimate, and anything that fails leaves the plans as they were.

const RECORDED = "/voz/grabadas?h=";
const MP3 = /\.mp3$/;

async function withRecording(plan: ChapterPlan, path: string): Promise<ChapterPlan> {
  const answer = await fetch(path.replace(MP3, ".json"));
  if (!answer.ok) {
    return plan;
  }
  const alignment = (await answer.json()) as Alignment;
  return { says: plan.says, times: chapterTimes(chapterScript(plan.says), alignment), audio: path };
}

export async function recordedPlans(
  chapters: ExplainerChapter[],
  plans: ChapterPlan[],
  locale: string,
  source: string,
): Promise<ChapterPlan[]> {
  try {
    const paths = await Promise.all(
      chapters.map((chapter) => {
        const narration = narrationOf(chapter, locale, source);
        return voicePath(narration.lang, narration.text);
      }),
    );
    const hashes = paths.map((path) => path.slice(VOICE_PREFIX.length).replace(MP3, ""));
    const answer = await fetch(`${RECORDED}${hashes.join(",")}`);
    if (!answer.ok) {
      return plans;
    }
    const { recorded } = (await answer.json()) as { recorded: string[] };
    return await Promise.all(
      plans.map((plan, index) => {
        const path = paths[index];
        return path && recorded.includes(hashes[index] ?? "") ? withRecording(plan, path) : plan;
      }),
    );
  } catch {
    return plans;
  }
}
