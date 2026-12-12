import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each fresh import of the pipeline stands for a dev reload: a new createShikoVideoMaker function.
const loadVideoMaker = async () => {
  vi.resetModules();
  vi.doMock("@shikoai/pipeline", () => ({ createShikoVideoMaker: vi.fn(() => ({ id: Math.random() })) }));
  return (await import("./video-maker")).videoMaker;
};

describe("videoMaker", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("KOKORO_PYTHON", process.execPath);
    delete (globalThis as { shikoVideoMaker?: unknown }).shikoVideoMaker;
  });
  afterEach(() => vi.unstubAllEnvs());

  it("keeps one maker while the pipeline code stays the same", async () => {
    const videoMaker = await loadVideoMaker();
    expect(videoMaker()).toBe(videoMaker());
  });

  it("builds a new maker when a reload brings new pipeline code", async () => {
    const before = (await loadVideoMaker())();
    const after = (await loadVideoMaker())();
    expect(after).not.toBe(before);
  });
});
