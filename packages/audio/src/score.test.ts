import type { Shot, VoiceTrack } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { buildMixArgs, loudnormFilter, parseLoudnorm } from "./audio-mix";
import { scoreSpecFor } from "./score-spec";

const words = [1, 2, 3, 4, 5].map((line) => ({ w: "Word", s: line * 5, e: line * 5 + 0.5, line }));
const voice: VoiceTrack = { wavPath: "voice.wav", words, segments: [{ start: 0, end: 1, text: "x" }], durationSeconds: 28 };
const shot = (cueLine: number, over: Partial<Shot> = {}): Shot => ({
  cueLine,
  cueWord: "Word",
  set: "valley",
  camera: "aerial-drift",
  mood: "sunset",
  actors: [],
  options: {},
  letterbox: false,
  ...over,
});

describe("scoreSpecFor", () => {
  const shots = {
    shots: [
      shot(1),
      shot(2, { set: "battlefield", actors: ["cavalry"] }),
      shot(3, { overlay: { kind: "wait", text: "WAIT." } }),
      shot(4, { actors: ["cannons"], mood: "storm", overlay: { kind: "date", text: "1450" } }),
      shot(5),
    ],
  };
  const spec = scoreSpecFor(shots, voice, "battle", 28);

  it("puts a whoosh on every cut except the first frame", () => {
    expect(spec.cuts).toEqual([9.8, 14.8, 19.8, 24.8]);
    expect(spec.hits.filter((h) => h.kind === "whoosh").map((h) => h.t)).toEqual(spec.cuts);
  });

  it("drops the music for a wait beat, from its cue −0.25 to the next cue −0.15", () => {
    expect(spec.silence).toEqual([{ from: 14.55, to: 19.65 }]);
  });

  it("gives a battle mood drums from the first cut to the end", () => {
    expect(spec.drums).toEqual([{ from: 9.8, to: 26, bpm: 104, gain: 1 }]);
  });

  it("adds hooves, clashes, a roar, booms, thunder and an impact where the shots ask", () => {
    const kinds = new Set(spec.hits.map((h) => h.kind));
    for (const kind of ["clash", "roar", "boom", "thunder", "impact"]) expect(kinds.has(kind as never)).toBe(true);
    expect(spec.hooves).toEqual([{ from: 9.8, to: 14.8 }]);
  });

  it("never places a hit in the last 0.2 s", () => {
    const late = scoreSpecFor({ shots: [shot(1), shot(2), shot(3), shot(5, { actors: ["cannons"] })] }, voice, "night", 25.6);
    expect(Math.max(...late.hits.map((h) => h.t))).toBeLessThanOrEqual(25.4);
    expect(late.drums).toEqual([]);
  });
});

describe("the mix", () => {
  it("keeps the voice on top and cuts to the video's length", () => {
    const args = buildMixArgs({ voicePath: "v.wav", musicPath: "m.wav", sfxPath: "s.wav", seconds: 30 }, "raw.wav").join(" ");
    expect(args).toContain("sidechaincompress=threshold=0.04:ratio=5");
    expect(args).toContain("volume=-13.5dB");
    expect(args).toContain("volume=-15dB");
    expect(args).toContain("atrim=0:30.000");
  });

  it("normalises to −14 LUFS in two passes", () => {
    const stderr = 'noise\n{\n"input_i" : "-19.90",\n"input_tp" : "-3.1",\n"input_lra" : "6.0",\n"input_thresh" : "-30.1",\n"target_offset" : "0.2"\n}\n';
    const measured = parseLoudnorm(stderr);
    expect(loudnormFilter()).toBe("loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json");
    expect(loudnormFilter(measured)).toContain("measured_I=-19.90");
    expect(loudnormFilter(measured)).toContain("linear=true");
  });
});
