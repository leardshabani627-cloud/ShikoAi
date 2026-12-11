import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { runHyperframes } from "./hyperframes-cli";
import { outputTail, runProcess } from "./process-runner";

/** Brightness of one still, 0–255: the mean, and the spread between the darkest and brightest tenth. */
export interface FrameStats {
  meanLuma: number;
  spread: number;
}

/** A frame no viewer should see: near-black, one flat colour, or blown out to white. */
export function isBadFrame(stats: FrameStats): boolean {
  return stats.meanLuma < 12 || stats.spread < 8 || stats.meanLuma > 238;
}

/** Reads YAVG, YLOW and YHIGH from ffmpeg's signalstats metadata output. */
export function parseSignalStats(output: string): FrameStats {
  const value = (key: string) => {
    const match = new RegExp(`lavfi\\.signalstats\\.${key}=([\\d.]+)`).exec(output);
    if (!match?.[1]) throw new Error(`ffmpeg printed no ${key}`);
    return Number(match[1]);
  };
  return { meanLuma: value("YAVG"), spread: value("YHIGH") - value("YLOW") };
}

export async function frameStats(imagePath: string): Promise<FrameStats> {
  const result = await runProcess("ffmpeg", ["-hide_banner", "-i", imagePath, "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"]);
  if (result.exitCode !== 0) throw new Error(`ffmpeg could not read ${imagePath}:\n${outputTail(result.stderr)}`);
  return parseSignalStats(result.stdout + result.stderr);
}

export interface StillsResult {
  sheetPaths: string[];
  framePaths: string[];
  stats: FrameStats[];
  bad: number[];
}

/** Captures one still per time with `hyperframes snapshot`, plus a contact sheet, and measures each still. */
export async function captureStills(sceneDir: string, times: readonly number[], outDir: string): Promise<StillsResult> {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const at = times.map((t) => t.toFixed(2)).join(",");
  await runHyperframes(["snapshot", path.resolve(sceneDir), "--at", at, "--no-end", "--timeout", "170000", "-o", path.resolve(outDir)], { quiet: true });

  const files = (await readdir(outDir)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const framePaths = files.filter((f) => f.endsWith(".png") && !/contact-sheet/i.test(f)).map((f) => path.join(outDir, f));
  const sheets = files.filter((f) => /contact-sheet/i.test(f)).map((f) => path.join(outDir, f));
  if (framePaths.length !== times.length) throw new Error(`hyperframes snapshot wrote ${framePaths.length} stills, expected ${times.length}`);

  const stats = await Promise.all(framePaths.map(frameStats));
  const bad = stats.flatMap((s, i) => (isBadFrame(s) ? [i] : []));
  return { sheetPaths: sheets.length ? sheets : framePaths, framePaths, stats, bad };
}
