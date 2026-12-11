import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { z } from "zod";

export interface MixInput {
  videoPath: string;
  voicePath: string;
  musicPath: string;
  sfxPath: string;
  seconds: number;
  outPath: string;
}

/** Social target: −14 LUFS integrated, true peak −1.5 dBTP. */
export const LOUDNESS = { integrated: -14, truePeak: -1.5, range: 11 } as const;

/**
 * Voice on top: music −13.5 dB and ducked under the voice (sidechain), effects −15 dB, all cut to the
 * video's length. Writes an uncompressed WAV.
 */
export function buildMixArgs(input: Omit<MixInput, "videoPath" | "outPath">, rawPath: string): string[] {
  const d = input.seconds.toFixed(3);
  const graph =
    `[0]aresample=48000,pan=stereo|c0=c0|c1=c0,apad=whole_dur=${d},asplit=2[v][key];` +
    `[1]aresample=48000,volume=-13.5dB[m];[m][key]sidechaincompress=threshold=0.04:ratio=5:attack=20:release=450[md];` +
    `[2]aresample=48000,volume=-15dB[fx];[v][md][fx]amix=inputs=3:normalize=0,atrim=0:${d}[out]`;
  return ["-y", "-i", input.voicePath, "-i", input.musicPath, "-i", input.sfxPath, "-filter_complex", graph, "-map", "[out]", "-ar", "48000", rawPath];
}

const MeasuredSchema = z.object({
  input_i: z.string(),
  input_tp: z.string(),
  input_lra: z.string(),
  input_thresh: z.string(),
  target_offset: z.string(),
});
export type Loudness = z.infer<typeof MeasuredSchema>;

/** The loudnorm filter: the measuring pass, or the second, linear pass with the first pass's numbers. */
export function loudnormFilter(measured?: Loudness): string {
  const target = `loudnorm=I=${LOUDNESS.integrated}:TP=${LOUDNESS.truePeak}:LRA=${LOUDNESS.range}`;
  if (!measured) return `${target}:print_format=json`;
  return (
    `${target}:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}` +
    `:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true`
  );
}

/** The JSON block loudnorm prints at the end of its stderr. */
export function parseLoudnorm(stderr: string): Loudness {
  const start = stderr.lastIndexOf("{");
  const end = stderr.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("ffmpeg printed no loudness measurement");
  return MeasuredSchema.parse(JSON.parse(stderr.slice(start, end + 1)));
}

function ffmpeg(args: readonly string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", ...args], { shell: false, windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) return resolve(stderr);
      reject(new Error(`ffmpeg failed (exit ${code}):\n${stderr.trim().split(/\r?\n/).slice(-6).join("\n")}`));
    });
  });
}

/** Mixes the three tracks, normalises them in two passes and puts them under the silent video. */
export async function mixAndMux(input: MixInput): Promise<void> {
  const raw = `${input.outPath}.mix-raw.wav`;
  const mixed = `${input.outPath}.mix.wav`;
  try {
    await ffmpeg(buildMixArgs(input, raw));
    const measured = parseLoudnorm(await ffmpeg(["-i", raw, "-af", loudnormFilter(), "-f", "null", "-"]));
    await ffmpeg(["-y", "-i", raw, "-af", loudnormFilter(measured), "-ar", "48000", mixed]);
    await ffmpeg([
      "-y", "-i", input.videoPath, "-i", mixed, "-map", "0:v", "-map", "1:a",
      "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", input.outPath,
    ]);
  } finally {
    await Promise.all([rm(raw, { force: true }), rm(mixed, { force: true })]);
  }
}
