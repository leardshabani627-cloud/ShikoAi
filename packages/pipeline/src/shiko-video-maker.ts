// The composition root: the only place that wires the real adapters into makeVideo.
// render-video.ts (scenes + renderer) and file-job-store.ts belong to it.
import { GoogleGenAI } from "@google/genai";
import type { RenderedVideoFile } from "@shikoai/core";
import { createCopywriter, createGeminiCopyModel } from "@shikoai/copywriter";
import { downloadImage, listStyles } from "@shikoai/scenes";
import { createFileScrapeCache, createFirecrawlPageSource, createProductReader } from "@shikoai/scraper";
import { createFileJobStore } from "./file-job-store";
import { createVideoMaker, type VideoMaker } from "./make-video";
import { renderVideo, type RenderedProductVideo } from "./render-video";

export interface ShikoVideoMakerConfig {
  firecrawlApiKey: string;
  geminiApiKey: string;
  /** Gemini models to try, in order. Default: the copywriter's free models. */
  geminiModels?: readonly string[];
  /** Where `<jobId>.mp4`, `<jobId>.json` and `<jobId>-product.<ext>` go. */
  outputDir: string;
  /** Keep read product pages here for 24 h. Leave out to always read fresh. */
  scrapeCacheDir?: string;
}

/** makeVideo with Firecrawl, Gemini, the scene templates, HyperFrames and JSON job files. */
export function createShikoVideoMaker(config: ShikoVideoMakerConfig): VideoMaker {
  const cache = config.scrapeCacheDir ? createFileScrapeCache({ dir: config.scrapeCacheDir }) : undefined;
  const gemini = new GoogleGenAI({ apiKey: config.geminiApiKey });

  return createVideoMaker({
    reader: createProductReader({ source: createFirecrawlPageSource(config.firecrawlApiKey), cache }),
    copywriter: createCopywriter({
      model: createGeminiCopyModel(gemini, { models: config.geminiModels }),
      styles: listStyles().map((style) => style.meta),
    }),
    images: { download: (imageUrl, target) => downloadImage(imageUrl, target.dir, target.baseName) },
    renderer: {
      // The image is a file the pipeline downloaded itself, so local files are allowed here.
      render: async ({ styleId, platform, scene, outPath }) =>
        videoFileOf(await renderVideo(styleId, scene, outPath, { platform, quiet: true, allowLocalFiles: true })),
    },
    jobs: createFileJobStore(config.outputDir),
    outputDir: config.outputDir,
  });
}

function videoFileOf(video: RenderedProductVideo): RenderedVideoFile {
  const { path, width, height, durationSeconds, fps, sizeBytes } = video;
  return { path, width, height, durationSeconds, fps, sizeBytes };
}
