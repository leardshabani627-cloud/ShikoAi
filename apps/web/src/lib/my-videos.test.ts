import { describe, expect, it } from "vitest";
import { MY_VIDEOS_MAX, parseMyVideos, patchVideo, resumable, withoutVideo, withVideo, type MyVideo } from "./my-videos";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const video = (n: number, more: Partial<MyVideo> = {}): MyVideo => ({
  jobId: id(n), prompt: `prompt ${n}`, seconds: 30, createdAt: "2026-12-11T10:00:00.000Z", status: "done", ...more,
});

describe("my videos", () => {
  it("reads the saved list and drops what it can't read", () => {
    expect(parseMyVideos(null)).toEqual([]);
    expect(parseMyVideos("not json")).toEqual([]);
    expect(parseMyVideos(JSON.stringify([video(1), { jobId: "x" }, video(2)])).map((v) => v.jobId)).toEqual([id(1), id(2)]);
  });

  it("puts a new video first, replaces the same job, and keeps at most the cap", () => {
    const list = Array.from({ length: MY_VIDEOS_MAX }, (_, n) => video(n + 1));
    const next = withVideo(list, video(5, { title: "again" }));
    expect(next[0]).toMatchObject({ jobId: id(5), title: "again" });
    expect(next).toHaveLength(MY_VIDEOS_MAX);
    expect(withVideo(list, video(99))).toHaveLength(MY_VIDEOS_MAX);
  });

  it("patches one video, keeps the same list when nothing changes, and removes one", () => {
    const list = [video(1, { status: "making" }), video(2)];
    expect(patchVideo(list, id(1), { status: "done", title: "T" })[0]).toMatchObject({ status: "done", title: "T" });
    expect(patchVideo(list, id(2), { status: "done" })).toBe(list);
    expect(withoutVideo(list, id(1)).map((v) => v.jobId)).toEqual([id(2)]);
  });

  it("offers the newest video again only while it was being made", () => {
    expect(resumable([video(1, { status: "making" }), video(2)])?.jobId).toBe(id(1));
    expect(resumable([video(1), video(2, { status: "making" })])).toBeUndefined();
    expect(resumable([])).toBeUndefined();
  });
});
