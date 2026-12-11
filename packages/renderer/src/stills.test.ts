import { describe, expect, it } from "vitest";
import { isBadFrame, parseSignalStats } from "./stills";
import { findVideoFormatProblems } from "./video-format";

describe("frame checks", () => {
  it("flags near-black, flat and blown-out stills, and passes a normal one", () => {
    expect(isBadFrame({ meanLuma: 8, spread: 20 })).toBe(true);
    expect(isBadFrame({ meanLuma: 120, spread: 4 })).toBe(true);
    expect(isBadFrame({ meanLuma: 245, spread: 30 })).toBe(true);
    expect(isBadFrame({ meanLuma: 120, spread: 40 })).toBe(false);
  });

  it("reads ffmpeg's signalstats output", () => {
    const out = "frame:0\nlavfi.signalstats.YMIN=0\nlavfi.signalstats.YLOW=16\nlavfi.signalstats.YAVG=93.4\nlavfi.signalstats.YHIGH=181\n";
    expect(parseSignalStats(out)).toEqual({ meanLuma: 93.4, spread: 165 });
  });
});

describe("video format", () => {
  const probe = { width: 1080, height: 1920, fps: 30 };
  it("accepts 30.0 s and rejects 31 s and 9 s", () => {
    expect(findVideoFormatProblems({ ...probe, durationSeconds: 30 })).toEqual([]);
    expect(findVideoFormatProblems({ ...probe, durationSeconds: 31 })).toHaveLength(1);
    expect(findVideoFormatProblems({ ...probe, durationSeconds: 9 })).toHaveLength(1);
  });
});
