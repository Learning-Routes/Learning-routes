import type { ExplainerChapter } from "@learning-routes/core/content/explainer";
import { chapterScript, chapterTimes } from "@learning-routes/core/content/explainer-timing";

// The one clock an explainer's picture follows (Platform STEP 24 §4): the chapter's recording when
// there is one, otherwise a timer at the estimated pace, so a draft plays before it has a voice.

export interface ChapterPlan {
  says: string[];
  times: ReturnType<typeof chapterTimes>;
  /** The chapter's recording, when there is one; the estimate plays without. */
  audio: string | null;
}

const said = (chapter: ExplainerChapter, locale: string, source: string) =>
  chapter.beats.map((beat) => {
    const say = beat.say as Record<string, string | undefined>;
    return say[locale] ?? say[source] ?? Object.values(say)[0] ?? "";
  });

/** A chapter timed by its estimate: what the player shows before any recording is found. */
export function estimatedPlan(
  chapter: ExplainerChapter,
  locale: string,
  source: string,
): ChapterPlan {
  const says = said(chapter, locale, source);
  return { says, times: chapterTimes(chapterScript(says)), audio: null };
}

/** Time that runs from a recording, or from the page's own clock when there is none. */
export class Clock {
  private audio: HTMLAudioElement | null = null;
  private startedAt = 0;
  private offset = 0;
  private running = false;
  private rate = 1;

  use(audio: HTMLAudioElement | null): void {
    const at = this.now();
    this.pause();
    this.audio = audio;
    if (audio) {
      audio.playbackRate = this.rate;
    }
    this.seek(at);
  }

  now(): number {
    if (this.audio) {
      return this.audio.currentTime;
    }
    return this.running
      ? this.offset + ((performance.now() - this.startedAt) / 1000) * this.rate
      : this.offset;
  }

  get playing(): boolean {
    return this.audio ? !this.audio.paused : this.running;
  }

  async play(): Promise<void> {
    if (this.audio) {
      try {
        await this.audio.play();
      } catch {
        // A browser that refuses sound still shows the picture: fall back to the page's clock.
        this.use(null);
        void this.play();
      }
      return;
    }
    if (!this.running) {
      this.startedAt = performance.now();
      this.running = true;
    }
  }

  pause(): void {
    if (this.audio) {
      this.audio.pause();
      return;
    }
    this.offset = this.now();
    this.running = false;
  }

  seek(seconds: number): void {
    const at = Math.max(0, seconds);
    if (this.audio) {
      this.audio.currentTime = at;
      return;
    }
    this.offset = at;
    this.startedAt = performance.now();
  }

  /** Changes the speed and gives it back, for the control that shows it. */
  setRate(rate: number): number {
    this.offset = this.now();
    this.startedAt = performance.now();
    this.rate = rate;
    if (this.audio) {
      this.audio.playbackRate = rate;
    }
    return rate;
  }
}
