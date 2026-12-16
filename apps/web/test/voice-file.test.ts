import { voicePath } from "@learning-routes/core/voice";
import { describe, expect, it } from "vitest";
import { voiceFile } from "../workers/voice";

const bucket = (files: Record<string, string>) => ({
  head: async (key: string) => (files[key] === undefined ? null : {}),
  get: async (key: string) => {
    const words = files[key];
    return words === undefined
      ? null
      : { body: new Response(words).body as ReadableStream, size: words.length };
  },
});

describe("a phrase's recording", () => {
  it("is served from the bucket by its hash, kept a day so a new take reaches browsers", async () => {
    const path = await voicePath("en-US", "Hi! Good morning.");
    const key = path.replace("/voz/", "");
    const answer = await voiceFile(
      new Request(`https://learningroutes.com${path}`),
      bucket({ [key]: "mp3 bytes" }),
    );
    expect(answer?.status).toBe(200);
    expect(answer?.headers.get("content-type")).toBe("audio/mpeg");
    expect(answer?.headers.get("cache-control")).toContain("max-age=86400");
    expect(await answer?.text()).toBe("mp3 bytes");
  });

  it("answers 304 with no bytes when asked again with the tag of the take it holds", async () => {
    const path = await voicePath("en-US", "Hi! Good morning.");
    const key = path.replace("/voz/", "");
    const tagged = {
      head: async (asked: string) => (asked === key ? { httpEtag: '"take-2"' } : null),
      get: async (asked: string) =>
        asked === key
          ? { body: new Response("new take").body as ReadableStream, size: 8, httpEtag: '"take-2"' }
          : null,
    };
    const again = (tag: string) =>
      voiceFile(
        new Request(`https://learningroutes.com${path}`, { headers: { "if-none-match": tag } }),
        tagged,
      );
    const same = await again('"take-2"');
    expect(same?.status).toBe(304);
    expect(same?.body).toBeNull();
    const old = await again('"take-1"');
    expect(old?.status).toBe(200);
    expect(old?.headers.get("etag")).toBe('"take-2"');
    expect(await old?.text()).toBe("new take");
  });

  it("answers 404, briefly kept, for a phrase nobody recorded", async () => {
    const path = await voicePath("en-US", "Never recorded.");
    const answer = await voiceFile(new Request(`https://learningroutes.com${path}`), bucket({}));
    expect(answer?.status).toBe(404);
    expect(answer?.headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("serves a route's cover by the route's id, kept an hour since it can be replaced", async () => {
    const id = "01a1e5c5-6147-7e72-978c-ac1fceb1cff4";
    const files = bucket({ [`cover/${id}.webp`]: "webp bytes" });
    const answer = await voiceFile(
      new Request(`https://learningroutes.com/portada/${id}.webp`),
      files,
    );
    expect(answer?.status).toBe(200);
    expect(answer?.headers.get("content-type")).toBe("image/webp");
    expect(answer?.headers.get("cache-control")).toContain("max-age=3600");
    const none = await voiceFile(
      new Request("https://learningroutes.com/portada/01a1e5c5-6147-7e72-978c-000000000000.webp"),
      files,
    );
    // No cover: one clear pixel, so the drawn cover shows and nothing is logged as missing.
    expect(none?.status).toBe(200);
    expect(none?.headers.get("content-type")).toBe("image/webp");
    expect((await none?.arrayBuffer())?.byteLength).toBeLessThan(100);
  });

  it("serves a lesson's picture by the hash of its bytes, for a year, and 404 when unknown", async () => {
    const hash = "ab".repeat(32);
    const files = bucket({ [`img/${hash}.webp`]: "webp bytes" });
    const answer = await voiceFile(
      new Request(`https://learningroutes.com/imagen/${hash}.webp`),
      files,
    );
    expect(answer?.status).toBe(200);
    expect(answer?.headers.get("content-type")).toBe("image/webp");
    expect(answer?.headers.get("cache-control")).toContain("immutable");
    const none = await voiceFile(
      new Request(`https://learningroutes.com/imagen/${"cd".repeat(32)}.webp`),
      files,
    );
    expect(none?.status).toBe(404);
  });

  it("leaves every other address to the pages, and refuses to be written to", async () => {
    const elsewhere = ["/voz/", "/voz/../secret.mp3", "/voz/abc.mp3", "/inicio", "/portada/x.webp"];
    for (const path of elsewhere) {
      expect(await voiceFile(new Request(`https://learningroutes.com${path}`), bucket({}))).toBe(
        null,
      );
    }
    const path = await voicePath("en-US", "Hi!");
    const put = await voiceFile(
      new Request(`https://learningroutes.com${path}`, { method: "PUT", body: "x" }),
      bucket({}),
    );
    expect(put?.status).toBe(405);
  });

  it("serves a lesson's video and its captions by hash, and a part of the video when asked", async () => {
    const hash = "ef".repeat(32);
    const bytes = "0123456789";
    const files = {
      head: async () => null,
      get: async (key: string, options?: { range: Headers }) => {
        if (key === `video/${hash}.vtt`) {
          return { body: new Response("WEBVTT").body as ReadableStream, size: 6 };
        }
        if (key !== `video/${hash}.mp4`) {
          return null;
        }
        // The bucket reads the range itself; here, only "bytes=2-5".
        const part = options ? { offset: 2, length: 4 } : undefined;
        const body = part ? bytes.slice(2, 6) : bytes;
        return { body: new Response(body).body as ReadableStream, size: bytes.length, range: part };
      },
    };
    const address = `https://learningroutes.com/video/${hash}.mp4`;
    const whole = await voiceFile(new Request(address), files);
    expect(whole?.status).toBe(200);
    expect(whole?.headers.get("content-type")).toBe("video/mp4");
    expect(whole?.headers.get("accept-ranges")).toBe("bytes");
    expect(whole?.headers.get("cache-control")).toContain("immutable");
    const part = await voiceFile(new Request(address, { headers: { range: "bytes=2-5" } }), files);
    expect(part?.status).toBe(206);
    expect(part?.headers.get("content-range")).toBe("bytes 2-5/10");
    expect(part?.headers.get("content-length")).toBe("4");
    expect(await part?.text()).toBe("2345");
    const captions = await voiceFile(
      new Request(`https://learningroutes.com/video/${hash}.vtt`),
      files,
    );
    expect(captions?.headers.get("content-type")).toBe("text/vtt; charset=utf-8");
    expect(captions?.headers.has("accept-ranges")).toBe(false);
    const none = await voiceFile(
      new Request(`https://learningroutes.com/video/${"cd".repeat(32)}.mp4`),
      files,
    );
    expect(none?.status).toBe(404);
  });
});

describe("an explainer chapter's recording (Platform STEP 24 §3)", () => {
  const hash = (n: number) => String(n).repeat(64).slice(0, 64);

  it("serves the alignment beside the sound, kept a day like the sound", async () => {
    const answer = await voiceFile(
      new Request(`https://learningroutes.com/voz/${hash(1)}.json`),
      bucket({ [`${hash(1)}.json`]: '{"characters":[]}' }),
    );
    expect(answer?.status).toBe(200);
    expect(answer?.headers.get("content-type")).toBe("application/json");
    expect(answer?.headers.get("cache-control")).toContain("max-age=86400");
  });

  it("says in one answer which chapters are recorded, ignoring what is no hash, at most 16", async () => {
    const files = bucket({ [`${hash(1)}.json`]: "{}", [`${hash(3)}.json`]: "{}" });
    const asked = [hash(1), hash(2), hash(3), "nope", "../x"].join(",");
    const answer = await voiceFile(
      new Request(`https://learningroutes.com/voz/grabadas?h=${asked}`),
      files,
    );
    expect(await answer?.json()).toEqual({ recorded: [hash(1), hash(3)] });
    expect(answer?.headers.get("cache-control")).toBe("public, max-age=300");
    const many = Array.from({ length: 20 }, () => hash(1)).join(",");
    const capped = await voiceFile(
      new Request(`https://learningroutes.com/voz/grabadas?h=${many}`),
      files,
    );
    const body = (await capped?.json()) as { recorded: string[] } | undefined;
    expect(body?.recorded).toHaveLength(16);
  });

  it("refuses to be written to", async () => {
    const answer = await voiceFile(
      new Request("https://learningroutes.com/voz/grabadas", { method: "POST" }),
      bucket({}),
    );
    expect(answer?.status).toBe(405);
  });
});
