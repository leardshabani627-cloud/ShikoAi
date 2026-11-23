import { mkdir } from "node:fs/promises";
import path from "node:path";
import { outputTail, runProcess } from "./process-runner";
import { probeVideo } from "./video-probe";

export interface SideBySideOptions {
  /** Height of each panel in px; width follows 9:16. Default 960 (540 wide). */
  panelHeight?: number;
}

/**
 * Puts several vertical videos next to each other in one MP4, for comparing them.
 * Shorter videos hold their last frame until the longest one ends. Needs ffmpeg on PATH.
 */
export async function renderSideBySide(
  videoPaths: readonly string[],
  outPath: string,
  options: SideBySideOptions = {},
): Promise<void> {
  if (videoPaths.length < 2) throw new Error("Side by side needs at least two videos");

  const panelHeight = options.panelHeight ?? 960;
  const panelWidth = Math.round((panelHeight * 9) / 16 / 2) * 2;
  const durations = await Promise.all(videoPaths.map(async (file) => (await probeVideo(file)).durationSeconds));
  const longest = Math.max(...durations);

  const panels = durations.map((duration, index) => {
    const hold = (longest - duration).toFixed(3);
    return `[${index}:v]scale=${panelWidth}:${panelHeight},setsar=1,tpad=stop_mode=clone:stop_duration=${hold}[p${index}]`;
  });
  const stack = `${durations.map((_, index) => `[p${index}]`).join("")}hstack=inputs=${durations.length}[out]`;

  await mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  const result = await runProcess("ffmpeg", [
    "-v", "error", "-y",
    ...videoPaths.flatMap((file) => ["-i", file]),
    "-filter_complex", [...panels, stack].join(";"),
    "-map", "[out]",
    "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    path.resolve(outPath),
  ]);
  if (result.exitCode !== 0) throw new Error(`ffmpeg side-by-side failed:\n${outputTail(result.stderr)}`);
}
