import { VoiceTooLongError } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { createKokoroVoice, pausesFor } from "./kokoro-voice";
import { timeWords, tokensOf } from "./word-timing";

describe("tokensOf", () => {
  it("keeps the display words, with diacritics and punctuation", () => {
    const tokens = tokensOf({ display: "Krujë, Albania.", spoken: "Krooyuh, Albania." });
    expect(tokens.map((t) => t.w)).toEqual(["Krujë,", "Albania."]);
  });

  it("gives a year in digits the weight of its spoken words", () => {
    const tokens = tokensOf({ display: "In 1443, he came.", spoken: "In fourteen forty-three, he came." });
    const [, year, he] = tokens;
    expect(year!.w).toBe("1443,");
    expect(year!.weight).toBeGreaterThan(he!.weight * 4);
  });
});

describe("timeWords", () => {
  it("fills the line's span, first word at its start and last at its end, strictly in order", () => {
    const { words, segments } = timeWords([{ display: "The boy came back.", spoken: "The boy came back." }], [{ start: 1, end: 3 }]);
    expect(words[0]!.s).toBe(1);
    expect(words.at(-1)!.e).toBe(3);
    for (let i = 1; i < words.length; i++) expect(words[i]!.s).toBeGreaterThan(words[i - 1]!.s);
    expect(segments).toEqual([{ start: 1, end: 3, text: "The boy came back." }]);
  });
});

describe("pausesFor", () => {
  it("holds a longer pause before a one-word beat and a tail after the last line", () => {
    const lines = [
      { display: "They had 100,000 men.", spoken: "They had a hundred thousand men." },
      { display: "WAIT.", spoken: "Wait." },
      { display: "He won.", spoken: "He won." },
    ];
    expect(pausesFor(lines)).toEqual([0.8, 0.35, 1.2]);
  });
});

describe("createKokoroVoice", () => {
  const lines = [{ display: "One line.", spoken: "One line." }];
  const fakeRun = (durations: number[]) => {
    const speeds: number[] = [];
    const run = async (_script: string, job: unknown) => {
      speeds.push((job as { speed: number }).speed);
      const duration = durations[speeds.length - 1] ?? 99;
      return JSON.stringify({ spans: [{ start: 0.25, end: duration - 1.2 }], duration });
    };
    return { run, speeds };
  };

  it("speeds up by 0.05 until the voice fits", async () => {
    const { run, speeds } = fakeRun([33, 31, 29.5]);
    const track = await createKokoroVoice({ run }).speak(lines, { maxSeconds: 30, dir: "out" });
    expect(speeds).toEqual([1.05, 1.1, 1.15]);
    expect(track.durationSeconds).toBe(29.5);
  });

  it("throws VoiceTooLongError when even 1.15× is too long", async () => {
    const { run } = fakeRun([40, 39, 38]);
    await expect(createKokoroVoice({ run }).speak(lines, { maxSeconds: 30, dir: "out" })).rejects.toBeInstanceOf(VoiceTooLongError);
  });
});
