import { SceneDataSchema } from "@shikoai/core";
import { render, type RenderedVideo, type RenderQuality } from "@shikoai/renderer";
import { buildScene } from "@shikoai/scenes";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";

export interface RenderVideoOptions {
  quality?: RenderQuality;
  /** Hide the HyperFrames CLI's progress output. */
  quiet?: boolean;
  /** Build the filled scene here and keep it (for checks or debugging). Default: a temp folder, deleted afterwards. */
  sceneDir?: string;
  /** Accept file: image URLs. Only for samples and tests, never for user input. */
  allowLocalFiles?: boolean;
}

export interface RenderedProductVideo extends RenderedVideo {
  styleId: string;
  /** Set when `sceneDir` was given: where the filled scene was kept. */
  sceneDir?: string;
}

/**
 * Renders one product video: validates the data, fills the style's scene template
 * (escaped text, fitted sizes, formatted price, local images), renders it with HyperFrames
 * and checks the MP4 (exists, 1080x1920, 10–15 s).
 */
export async function renderVideo(
  styleId: string,
  data: unknown,
  outPath: string,
  options: RenderVideoOptions = {},
): Promise<RenderedProductVideo> {
  const sceneData = parseSceneData(data);
  const keepScene = options.sceneDir !== undefined;
  const sceneDir = options.sceneDir ?? (await mkdtemp(path.join(tmpdir(), `shikoai-${styleId}-`)));

  try {
    const built = await buildScene(styleId, sceneData, sceneDir, {
      allowLocalFiles: options.allowLocalFiles,
    });
    const video = await render(built.sceneDir, outPath, {
      quality: options.quality,
      quiet: options.quiet,
    });
    return keepScene ? { ...video, styleId, sceneDir: built.sceneDir } : { ...video, styleId };
  } finally {
    if (!keepScene) await rm(sceneDir, { recursive: true, force: true });
  }
}

function parseSceneData(data: unknown) {
  const result = SceneDataSchema.safeParse(data);
  if (result.success) return result.data;

  throw new Error(`Invalid product data:\n${z.prettifyError(result.error)}`);
}
