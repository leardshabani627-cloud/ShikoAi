import { describe, expect, it } from "vitest";
import { VideoJobSchema } from "./video-job";

const queuedJob = {
  id: "5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f",
  productUrl: "https://shop.example.com/p/sneaker",
  platform: "tiktok",
  status: "queued",
  createdAt: "2026-11-23T10:00:00Z",
};

describe("VideoJobSchema", () => {
  it("accepts a freshly queued job", () => {
    expect(VideoJobSchema.safeParse(queuedJob).success).toBe(true);
  });

  it("rejects an unknown platform", () => {
    const result = VideoJobSchema.safeParse({ ...queuedJob, platform: "vine" });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown status", () => {
    const result = VideoJobSchema.safeParse({ ...queuedJob, status: "done" });

    expect(result.success).toBe(false);
  });
});
