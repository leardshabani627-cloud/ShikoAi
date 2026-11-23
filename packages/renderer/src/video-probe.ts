import { z } from "zod";
import { outputTail, runProcess } from "./process-runner";

/** What ffprobe says about a video's first video stream. */
export interface VideoProbe {
  width: number;
  height: number;
  durationSeconds: number;
  fps: number;
}

const FfprobeOutputSchema = z.object({
  streams: z
    .array(
      z.object({
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        r_frame_rate: z.string().regex(/^\d+\/\d+$/),
      }),
    )
    .min(1),
  format: z.object({ duration: z.coerce.number().positive() }),
});

/** Parses `ffprobe -of json` output. Throws when the file has no usable video stream. */
export function parseFfprobeOutput(json: string): VideoProbe {
  const output = FfprobeOutputSchema.parse(JSON.parse(json));
  const [stream] = output.streams;
  if (!stream) throw new Error("ffprobe found no video stream");

  const [numerator = 0, denominator = 1] = stream.r_frame_rate.split("/").map(Number);

  return {
    width: stream.width,
    height: stream.height,
    durationSeconds: output.format.duration,
    fps: denominator === 0 ? 0 : numerator / denominator,
  };
}

/** Reads size, length and frame rate of a video file with ffprobe (must be on PATH). */
export async function probeVideo(filePath: string): Promise<VideoProbe> {
  const result = await runProcess("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height,r_frame_rate:format=duration",
    "-of",
    "json",
    filePath,
  ]);

  if (result.exitCode !== 0) {
    throw new Error(`ffprobe could not read ${filePath}:\n${outputTail(result.stderr)}`);
  }

  return parseFfprobeOutput(result.stdout);
}
