import { describe, expect, it } from "vitest";
import type { Shot } from "./shot-list";
import { CueNotFoundError, cueTime, timeShots } from "./shot-timing";
import type { WordTiming } from "./timing";

const words: WordTiming[] = [
  { w: "The", s: 0.25, e: 0.4, line: 1 },
  { w: "dragon", s: 0.4, e: 0.9, line: 1 },
  { w: "In", s: 2.0, e: 2.1, line: 2 },
  { w: "1443,", s: 2.1, e: 3.0, line: 2 },
  { w: "Krujë", s: 3.1, e: 3.6, line: 2 },
  { w: "WAIT.", s: 5.0, e: 5.4, line: 3 },
];

const shot = (cueLine: number, cueWord: string): Shot => ({
  cueLine,
  cueWord,
  set: "castle",
  camera: "orbit-aerial",
  mood: "sunset",
  actors: [],
  options: {},
  letterbox: false,
});

describe("cueTime", () => {
  it("finds the cue word by prefix, ignoring case, punctuation and accents in the rest", () => {
    expect(cueTime(words, 2, "kruj")).toBe(3.1);
    expect(cueTime(words, 2, "1443")).toBe(2.1);
  });

  it("falls back to the line's first word, and throws for a line that doesn't exist", () => {
    expect(cueTime(words, 2, "Albania")).toBe(2.0);
    expect(() => cueTime(words, 9, "x")).toThrow(CueNotFoundError);
  });
});

describe("timeShots", () => {
  it("starts at 0, cuts 0.2 s before each cue and ends at the video length", () => {
    const timed = timeShots([shot(1, "The"), shot(2, "Krujë"), shot(3, "WAIT")], words, 8);
    expect(timed.map((s) => [s.t, s.end])).toEqual([
      [0, 2.9],
      [2.9, 4.8],
      [4.8, 8],
    ]);
  });

  it("keeps every shot at least 1 s long", () => {
    const timed = timeShots([shot(1, "The"), shot(1, "dragon"), shot(2, "In")], words, 8);
    expect(timed.map((s) => s.t)).toEqual([0, 1, 2]);
  });
});
