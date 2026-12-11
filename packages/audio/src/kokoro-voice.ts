import { VoiceTooLongError, type ScriptLine, type VoiceMaker } from "@shikoai/core";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { lastJsonLine, type PythonRunner } from "./python-runner";
import { timeWords } from "./word-timing";

const SpeakOutputSchema = z.object({
  spans: z.array(z.object({ start: z.number(), end: z.number() })),
  duration: z.number().positive(),
});

/** Tried in order until the voice fits; faster than 1.15× starts to sound rushed. */
export const VOICE_SPEEDS = [1.05, 1.1, 1.15] as const;

const LEAD_IN = 0.25;
const LINE_PAUSE = 0.35;
/** Before a one-word line like "WAIT.": a held breath. */
const BEAT_PAUSE = 0.8;
/** After the last line, so the end card can breathe. */
const TAIL = 1.2;

export interface KokoroVoiceOptions {
  run: PythonRunner;
  /** Folder with kokoro-v1.0.onnx and voices-v1.0.bin. Default ~/.cache/kokoro. */
  modelsDir?: string;
  voice?: string;
}

/** The pause after each line. */
export function pausesFor(lines: readonly ScriptLine[]): number[] {
  return lines.map((_, index) => {
    const next = lines[index + 1];
    if (!next) return TAIL;
    const nextWords = next.display.split(/\s+/).filter(Boolean);
    return nextWords.length === 1 && /[.!]$/.test(next.display) ? BEAT_PAUSE : LINE_PAUSE;
  });
}

/** Kokoro reads the spoken lines; each display word is timed inside its line. */
export function createKokoroVoice(options: KokoroVoiceOptions): VoiceMaker {
  const models = options.modelsDir ?? path.join(os.homedir(), ".cache", "kokoro");
  const voice = options.voice ?? "am_onyx";

  return {
    async speak(lines, { maxSeconds, dir }) {
      const pauses = pausesFor(lines);
      let duration = 0;
      for (const speed of VOICE_SPEEDS) {
        const stdout = await options.run("speak.py", {
          lines: lines.map((line) => line.spoken),
          pauses,
          voice,
          speed,
          leadIn: LEAD_IN,
          out: dir,
          models,
        });
        const spoken = SpeakOutputSchema.parse(lastJsonLine(stdout));
        duration = spoken.duration;
        if (duration > maxSeconds) continue;

        const { words, segments } = timeWords(lines, spoken.spans);
        return { wavPath: path.join(dir, "voice.wav"), words, segments, durationSeconds: duration };
      }
      throw new VoiceTooLongError(duration, maxSeconds);
    },
  };
}
