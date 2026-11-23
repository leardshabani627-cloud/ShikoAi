// pnpm render:sample — renders the "clean" scene with its built-in sample data
// to output/sample-clean.mp4 and checks the file with ffprobe.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, type RenderedVideo } from "../src/index";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const scenePath = path.join(repoRoot, "packages", "scenes", "templates", "clean");
const outPath = path.join(repoRoot, "output", "sample-clean.mp4");

const expected = { width: 1080, height: 1920, seconds: 12, fps: 30 } as const;
const SECONDS_TOLERANCE = 0.1;

function sampleProblems(video: RenderedVideo): string[] {
  const problems: string[] = [];
  if (video.width !== expected.width || video.height !== expected.height) {
    problems.push(`frame ${video.width}x${video.height}, expected ${expected.width}x${expected.height}`);
  }
  if (Math.abs(video.durationSeconds - expected.seconds) > SECONDS_TOLERANCE) {
    problems.push(`length ${video.durationSeconds.toFixed(3)} s, expected about ${expected.seconds} s`);
  }
  if (Math.round(video.fps) !== expected.fps) {
    problems.push(`${video.fps} fps, expected ${expected.fps}`);
  }
  return problems;
}

async function main(): Promise<void> {
  console.log(`Rendering ${path.relative(repoRoot, scenePath)} -> ${path.relative(repoRoot, outPath)}`);
  const video = await render(scenePath, outPath);
  const sizeMb = (video.sizeBytes / 1024 / 1024).toFixed(2);

  console.log(
    `\nffprobe: ${video.width}x${video.height}, ${video.durationSeconds.toFixed(3)} s, ${video.fps} fps, ${sizeMb} MB`,
  );

  const problems = sampleProblems(video);
  if (problems.length > 0) {
    console.error(`Sample check FAILED: ${problems.join("; ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(`Sample check passed: ${video.path}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
