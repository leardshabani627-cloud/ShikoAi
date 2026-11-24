import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runHyperframes } from "./hyperframes-cli";
import { assertPromoFormat, type VideoFrame } from "./promo-format";
import { probeVideo, type VideoProbe } from "./video-probe";

/** HyperFrames encode presets: draft while iterating, looks for review, delivery for the final file. */
export type RenderQuality = "draft" | "looks" | "delivery";

/** Values for the scene's declared composition variables, e.g. `{ productName: "…" }`. */
export type SceneVariables = Readonly<Record<string, string | number | boolean>>;

export interface RenderOptions {
  quality?: RenderQuality;
  variables?: SceneVariables;
  /** Hide the CLI's progress output. */
  quiet?: boolean;
  /** The frame the MP4 must have. Default 1080x1920. */
  frame?: VideoFrame;
}

export interface RenderedVideo extends VideoProbe {
  /** Absolute path of the MP4. */
  path: string;
  sizeBytes: number;
}

/**
 * Renders a HyperFrames scene folder (one with an index.html) to an MP4,
 * then checks the file with ffprobe: it must exist, have the expected frame (default 1080x1920)
 * and last 10–15 s.
 */
export async function render(
  scenePath: string,
  outPath: string,
  options: RenderOptions = {},
): Promise<RenderedVideo> {
  const sceneDir = path.resolve(scenePath);
  const outputFile = path.resolve(outPath);

  await assertSceneFolder(sceneDir);
  await mkdir(path.dirname(outputFile), { recursive: true });
  await withVariablesFile(options.variables, (variablesFile) =>
    runHyperframes(buildRenderArgs(sceneDir, outputFile, { ...options, variablesFile }), {
      quiet: options.quiet,
    }),
  );

  const video = await describeVideo(outputFile);
  assertPromoFormat(video, options.frame);
  return video;
}

/** The `hyperframes render` arguments for one scene. Exported for tests. */
export function buildRenderArgs(
  sceneDir: string,
  outputFile: string,
  options: RenderOptions & { variablesFile?: string },
): string[] {
  const args = ["render", sceneDir, "--output", outputFile, "--quality", options.quality ?? "looks", "--strict"];
  if (options.variablesFile) args.push("--variables-file", options.variablesFile, "--strict-variables");
  if (options.quiet) args.push("--quiet");
  return args;
}

async function assertSceneFolder(sceneDir: string): Promise<void> {
  const entry = path.join(sceneDir, "index.html");
  const entryStat = await stat(entry).catch(() => null);
  if (entryStat?.isFile()) return;

  throw new Error(`Not a HyperFrames scene: ${entry} does not exist`);
}

async function describeVideo(outputFile: string): Promise<RenderedVideo> {
  const fileStat = await stat(outputFile).catch(() => null);
  if (!fileStat?.isFile() || fileStat.size === 0) {
    throw new Error(`Render finished but ${outputFile} is missing or empty`);
  }

  const probe = await probeVideo(outputFile);
  return { ...probe, path: outputFile, sizeBytes: fileStat.size };
}

/** Writes variables to a temp JSON file for the CLI and removes it afterwards. */
async function withVariablesFile<T>(
  variables: SceneVariables | undefined,
  run: (variablesFile: string | undefined) => Promise<T>,
): Promise<T> {
  if (!variables) return run(undefined);

  const dir = await mkdtemp(path.join(tmpdir(), "shikoai-render-"));
  try {
    const file = path.join(dir, "variables.json");
    await writeFile(file, JSON.stringify(variables), "utf8");
    return await run(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
