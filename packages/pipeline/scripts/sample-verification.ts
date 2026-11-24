// Shared by the sample scripts: render one sample in one style for one platform, then check it.
import { getPlatformPreset, type Platform, type PlatformPreset } from "@shikoai/core";
import { checkScene, type CheckFinding } from "@shikoai/renderer";
import { getStyle } from "@shikoai/scenes";
import type { SampleProduct } from "@shikoai/scenes/samples";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { renderVideo, type RenderedProductVideo } from "../src/index";

export const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));

/** Layout findings that mean text does not fit or sits under the platforms' buttons. */
const LAYOUT_RULE = /overflow|clip|safe_zone|overlap|offscreen|out_of_canvas/;

export interface VerifiedRender {
  video?: RenderedProductVideo;
  problems: string[];
}

function videoProblems(video: RenderedProductVideo, preset: PlatformPreset, expectedSeconds: number): string[] {
  const problems: string[] = [];
  if (video.width !== preset.width || video.height !== preset.height) {
    problems.push(`frame ${video.width}x${video.height}, expected ${preset.width}x${preset.height}`);
  }
  if (Math.abs(video.durationSeconds - expectedSeconds) > 0.1) {
    problems.push(`length ${video.durationSeconds.toFixed(3)} s, expected about ${expectedSeconds} s`);
  }
  if (Math.round(video.fps) !== preset.fps) problems.push(`${video.fps} fps, expected ${preset.fps}`);
  return problems;
}

function layoutProblems(findings: readonly CheckFinding[]): string[] {
  return findings
    .filter((finding) => finding.severity !== "info" && LAYOUT_RULE.test(finding.rule))
    .map((finding) => `${finding.rule}: ${finding.message.slice(0, 160)}`);
}

/**
 * Renders `sample` in `styleId` for `platform` to `outPath`, keeping the filled scene in
 * `sceneDir`, then checks it: HyperFrames check (no text overflow or clipping, and text inside the
 * safe zone: all of TikTok, Reels and Shorts for 9:16, the 80% title-safe box for 1:1) and ffprobe
 * (the platform's frame and fps, the style's length). Prints one summary line per check.
 */
export async function renderAndVerify(
  styleId: string,
  platform: Platform,
  sample: SampleProduct,
  outPath: string,
  sceneDir: string,
): Promise<VerifiedRender> {
  const preset = getPlatformPreset(platform);
  await rm(sceneDir, { recursive: true, force: true });
  const video = await renderVideo(styleId, sample.data, outPath, {
    platform,
    sceneDir,
    allowLocalFiles: true,
    quiet: true,
  });
  const check = await checkScene(sceneDir, { safeZone: preset.aspect === "square" ? "standard" : undefined });

  const sizeMb = (video.sizeBytes / 1024 / 1024).toFixed(2);
  console.log(`  ffprobe: ${video.width}x${video.height}, ${video.durationSeconds.toFixed(3)} s, ${video.fps} fps, ${sizeMb} MB`);
  console.log(`  check: ${check.ok ? "ok" : "FAILED"}, ${check.findings.length} finding(s)`);

  const expectedSeconds = getStyle(styleId).durationSeconds;
  const problems = [...videoProblems(video, preset, expectedSeconds), ...layoutProblems(check.findings)];
  if (!check.ok) problems.push("hyperframes check reported errors");
  return { video, problems };
}

/** Prints problems and returns whether there were none. */
export function report(label: string, problems: readonly string[]): boolean {
  problems.forEach((problem) => console.error(`  ✗ ${problem}`));
  if (problems.length === 0) console.log(`  ✓ ${label}`);
  return problems.length === 0;
}
