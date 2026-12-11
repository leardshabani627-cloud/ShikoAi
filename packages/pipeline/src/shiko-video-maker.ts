// The composition root: the only place that wires the real adapters into makeVideo.
import { GoogleGenAI } from "@google/genai";
import { createCodeScore, createKokoroVoice, createPythonRunner, mixAndMux } from "@shikoai/audio";
import type { RenderedVideoFile, VideoRenderer } from "@shikoai/core";
import { createGeminiDirector } from "@shikoai/director";
import { captureStills, probeVideo, render } from "@shikoai/renderer";
import { createFileResearchCache, createFirecrawlSearch, createWebResearcher } from "@shikoai/research";
import { createKitBuilder } from "@shikoai/scenes";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { createFileJobStore } from "./file-job-store";
import { createVideoMaker, type VideoMaker } from "./make-video";

export interface ShikoVideoMakerConfig {
  geminiApiKey: string;
  /** Without a key, research is skipped and the script keeps to what is widely known (or legend). */
  firecrawlApiKey?: string;
  /** The Python with kokoro-onnx installed (KOKORO_PYTHON). */
  kokoroPython: string;
  geminiModels?: readonly string[];
  outputDir: string;
  /** Research is kept here for 24 h. */
  cacheDir?: string;
  /** Gets a line per AI call (model, seconds, outcome), for diagnosing slow runs. */
  log?: (line: string) => void;
}

/** HyperFrames renders the silent picture; FFmpeg mixes voice, music and effects onto it. */
function createKitRenderer(): VideoRenderer {
  return {
    stills: (sceneDir, times, outDir) => captureStills(sceneDir, times, outDir),
    async render({ sceneDir, voicePath, musicPath, sfxPath, seconds, outPath }) {
      const silentPath = outPath.replace(/\.mp4$/, "-silent.mp4");
      await render(sceneDir, silentPath, { quality: "looks", quiet: true });
      await mixAndMux({ videoPath: silentPath, voicePath, musicPath, sfxPath, seconds, outPath });
      await rm(silentPath, { force: true });
      const probe = await probeVideo(outPath);
      const file: RenderedVideoFile = { ...probe, path: path.resolve(outPath), sizeBytes: (await stat(outPath)).size };
      return file;
    },
  };
}

/** makeVideo with Gemini, Firecrawl, Kokoro, the code score, the 3D kit and HyperFrames. */
export function createShikoVideoMaker(config: ShikoVideoMakerConfig): VideoMaker {
  const gemini = new GoogleGenAI({ apiKey: config.geminiApiKey });
  const python = createPythonRunner(config.kokoroPython);
  const cache = config.cacheDir ? createFileResearchCache(path.join(config.cacheDir, "research")) : undefined;
  const search = config.firecrawlApiKey ? createFirecrawlSearch(config.firecrawlApiKey) : { search: async () => [] };

  return createVideoMaker({
    director: createGeminiDirector(gemini, { models: config.geminiModels, log: config.log }),
    researcher: createWebResearcher(search, cache),
    voice: createKokoroVoice({ run: python }),
    score: createCodeScore({ run: python }),
    scenes: createKitBuilder(),
    renderer: createKitRenderer(),
    jobs: createFileJobStore(config.outputDir),
    outputDir: config.outputDir,
  });
}
