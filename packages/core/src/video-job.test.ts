import { describe, expect, it } from "vitest";
import { MakeVideoRequestSchema, VideoJobEventSchema, VideoJobSchema } from "./video-job";

const jobId = "5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f";
const request = { url: "https://shop.example.com/p/sneaker", platform: "tiktok", lang: "sq" };

const queuedJob = { id: jobId, status: "queued", createdAt: "2026-11-24T10:00:00Z", request, events: [] };

describe("MakeVideoRequestSchema", () => {
  it("accepts a link, a platform and a language; the style is optional", () => {
    expect(MakeVideoRequestSchema.parse(request)).toEqual(request);
    expect(MakeVideoRequestSchema.parse({ ...request, styleId: "bold" }).styleId).toBe("bold");
  });

  it.each([
    ["a link that is not http(s)", { url: "ftp://shop.example.com/p/1" }],
    ["an unknown platform", { platform: "vine" }],
    ["an unknown language", { lang: "de" }],
    ["an unknown style", { styleId: "neon" }],
  ])("refuses %s", (_case, change) => {
    expect(MakeVideoRequestSchema.safeParse({ ...request, ...change }).success).toBe(false);
  });
});

describe("VideoJobSchema", () => {
  it("accepts a freshly queued job", () => {
    expect(VideoJobSchema.safeParse(queuedJob).success).toBe(true);
  });

  it("rejects an unknown status", () => {
    expect(VideoJobSchema.safeParse({ ...queuedJob, status: "paused" }).success).toBe(false);
  });
});

describe("VideoJobEventSchema", () => {
  const at = "2026-11-24T10:00:05Z";

  it("accepts each event type with its own fields", () => {
    const events = [
      { type: "scraping", jobId, at, url: request.url },
      { type: "writing", jobId, at, productName: "Runner", lang: "sq" },
      { type: "rendering", jobId, at, styleId: "clean", styleChosenBy: "ai", platform: "tiktok" },
      { type: "done", jobId, at, videoPath: `output/${jobId}.mp4` },
      { type: "failed", jobId, at, error: { step: "scraping", code: "BLOCKED", message: "The shop refused" } },
    ];
    for (const event of events) expect(VideoJobEventSchema.safeParse(event).success).toBe(true);
  });

  it("refuses a failure without the step it happened in", () => {
    const event = { type: "failed", jobId, at, error: { message: "Something went wrong" } };

    expect(VideoJobEventSchema.safeParse(event).success).toBe(false);
  });
});
