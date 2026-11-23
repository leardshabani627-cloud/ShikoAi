// Shared by the sample scripts: render one sample in one style, then check what came out.
import { checkScene, type CheckFinding } from "@shikoai/renderer";
import type { SampleProduct } from "@shikoai/scenes/samples";
import { getStyle } from "@shikoai/scenes";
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

function videoProblems(video: RenderedProductVideo, expectedSeconds: number): string[] {
  const problems: string[] = [];
  if (video.width !== 1080 || video.height !== 1920) problems.push(`frame ${video.width}x${video.height}, expected 1080x1920`);
  if (Math.abs(video.durationSeconds - expectedSeconds) > 0.1) {
    problems.push(`length ${video.durationSeconds.toFixed(3)} s, expected about ${expectedSeconds} s`);
  }
  if (Math.round(video.fps) !== 30) problems.push(`${video.fps} fps, expected 30`);
  return problems;
}

function layoutProblems(findings: readonly CheckFinding[]): string[] {
  return findings
    .filter((finding) => finding.severity !== "info" && LAYOUT_RULE.test(finding.rule))
    .map((finding) => `${finding.rule}: ${finding.message.slice(0, 160)}`);
}

/**
 * Renders `sample` in `styleId` to `outPath`, keeping the filled scene in `sceneDir`, then checks
 * it: HyperFrames check (no text overflow, clipping or safe-zone finding) and ffprobe
 * (1080x1920, the style's length, 30 fps). Prints one summary line per check.
 */
export async function renderAndVerify(
  styleId: string,
  sample: SampleProduct,
  outPath: string,
  sceneDir: string,
): Promise<VerifiedRender> {
  await rm(sceneDir, { recursive: true, force: true });
  const video = await renderVideo(styleId, sample.data, outPath, { sceneDir, allowLocalFiles: true, quiet: true });
  const check = await checkScene(sceneDir);

  const sizeMb = (video.sizeBytes / 1024 / 1024).toFixed(2);
  console.log(`  ffprobe: ${video.width}x${video.height}, ${video.durationSeconds.toFixed(3)} s, ${video.fps} fps, ${sizeMb} MB`);
  console.log(`  check: ${check.ok ? "ok" : "FAILED"}, ${check.findings.length} finding(s)`);

  const problems = [...videoProblems(video, getStyle(styleId).durationSeconds), ...layoutProblems(check.findings)];
  if (!check.ok) problems.push("hyperframes check reported errors");
  return { video, problems };
}

/** Prints problems and returns whether there were none. */
export function report(label: string, problems: readonly string[]): boolean {
  problems.forEach((problem) => console.error(`  ✗ ${problem}`));
  if (problems.length === 0) console.log(`  ✓ ${label}`);
  return problems.length === 0;
}
