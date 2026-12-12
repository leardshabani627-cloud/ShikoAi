import { describe, expect, it } from "vitest";
import { countSpokenWords, spokenWordBudget } from "./script";
import { VideoJobEventSchema } from "./video-job";
import { PROMPT_LETTERS, VideoRequestSchema } from "./video-request";

describe("VideoRequestSchema", () => {
  it("defaults to 30 seconds and trims the prompt", () => {
    expect(VideoRequestSchema.parse({ prompt: "  The Battle of Torvioll " })).toEqual({ prompt: "The Battle of Torvioll", seconds: 30 });
  });

  it("rejects a 2-character prompt and lengths outside 10–30 s", () => {
    expect(VideoRequestSchema.safeParse({ prompt: "ab" }).success).toBe(false);
    expect(VideoRequestSchema.safeParse({ prompt: "Rome", seconds: 31 }).success).toBe(false);
    expect(VideoRequestSchema.safeParse({ prompt: "Rome", seconds: 9 }).success).toBe(false);
  });

  it("takes a long description of up to 3000 letters (about 500 words), not more", () => {
    expect(PROMPT_LETTERS).toEqual({ min: 3, max: 3000 });
    expect(VideoRequestSchema.safeParse({ prompt: "a".repeat(3000) }).success).toBe(true);
    expect(VideoRequestSchema.safeParse({ prompt: "a".repeat(3001) }).success).toBe(false);
  });
});

describe("spoken word budget", () => {
  it("is about 54–75 words for 30 s", () => {
    expect(spokenWordBudget(30)).toEqual({ min: 54, max: 75 });
    expect(countSpokenWords([{ display: "x", spoken: "one two  three" }, { display: "y", spoken: "four" }])).toBe(4);
  });
});

describe("VideoJobEventSchema", () => {
  const stamp = { jobId: "6f1c1d4e-8a7b-4c2d-9e3f-1a2b3c4d5e6f", at: "2026-12-09T10:00:00.000Z" };

  it("accepts every step, done and failed", () => {
    for (const type of ["researching", "writing", "voicing", "directing", "building", "checking", "rendering"]) {
      expect(VideoJobEventSchema.safeParse({ type, ...stamp }).success).toBe(true);
    }
    expect(VideoJobEventSchema.safeParse({ type: "done", ...stamp, videoPath: "a.mp4" }).success).toBe(true);
    expect(
      VideoJobEventSchema.safeParse({ type: "failed", ...stamp, error: { step: "writing", code: "QUOTA", message: "x" } }).success,
    ).toBe(true);
    expect(VideoJobEventSchema.safeParse({ type: "scraping", ...stamp }).success).toBe(false);
  });
});
