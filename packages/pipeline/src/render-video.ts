import { getPlatformPreset, PlatformSchema, SceneDataSchema, type Platform } from "@shikoai/core";
import { render, type RenderedVideo, type RenderQuality } from "@shikoai/renderer";
import { buildScene } from "@shikoai/scenes";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";

export interface RenderVideoOptions {
  /** Where the video goes: sets the frame (9:16 or 1:1) and the safe area text must stay in. Default "tiktok". */
  platform?: Platform;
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
  platform: Platform;
  /** Set when `sceneDir` was given: where the filled scene was kept. */
  sceneDir?: string;
}

/**
 * Renders one product video for one platform: validates the data, fills the style's layout for
 * the platform's frame (escaped text fitted inside its safe area, formatted price, local images),
 * renders it with HyperFrames and checks the MP4 (exists, the platform's frame, 10–15 s).
 */
export async function renderVideo(
  styleId: string,
  data: unknown,
  outPath: string,
  options: RenderVideoOptions = {},
): Promise<RenderedProductVideo> {
  const sceneData = parseSceneData(data);
  const platform = PlatformSchema.parse(options.platform ?? "tiktok");
  const preset = getPlatformPreset(platform);
  const keepScene = options.sceneDir !== undefined;
  const sceneDir = options.sceneDir ?? (await mkdtemp(path.join(tmpdir(), `shikoai-${styleId}-${platform}-`)));

  try {
    const built = await buildScene(styleId, platform, sceneData, sceneDir, {
      allowLocalFiles: options.allowLocalFiles,
    });
    const video = await render(built.sceneDir, outPath, {
      quality: options.quality,
      quiet: options.quiet,
      frame: { width: preset.width, height: preset.height },
    });
    const result = { ...video, styleId, platform };
    return keepScene ? { ...result, sceneDir: built.sceneDir } : result;
  } finally {
    if (!keepScene) await rm(sceneDir, { recursive: true, force: true });
  }
}

function parseSceneData(data: unknown) {
  const result = SceneDataSchema.safeParse(data);
  if (result.success) return result.data;

  throw new Error(`Invalid product data:\n${z.prettifyError(result.error)}`);
}
