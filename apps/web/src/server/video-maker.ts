import { createShikoVideoMaker, type VideoMaker } from "@shikoai/pipeline";
import { existsSync } from "node:fs";
import path from "node:path";

/** The repo root. Next runs with apps/web as its working directory. */
export const repoRoot = path.resolve(process.cwd(), "../..");

/** A key or tool is missing: the app can't make videos until whoever runs it sets it up. */
export class SetupError extends Error {}

/** The maker and the pipeline code that built it: a dev reload with new pipeline code gets a new maker. */
interface KeptMaker {
  maker: VideoMaker;
  builtBy: typeof createShikoVideoMaker;
}
const holder = globalThis as typeof globalThis & { shikoVideoMaker?: KeptMaker };

/** The Python with kokoro-onnx: KOKORO_PYTHON, or the repo's own venv. */
function kokoroPython(): string {
  const python = process.env.KOKORO_PYTHON?.trim() || path.join(repoRoot, "videos", ".venv-tts", "Scripts", "python.exe");
  if (!existsSync(python)) throw new SetupError(`No Kokoro Python at ${python}. Set KOKORO_PYTHON in the root .env.`);
  return python;
}

/**
 * The one video maker for this server, built from the root .env (loaded by next.config.ts). Kept on
 * globalThis so dev reloads don't build a new one each time, but rebuilt when a reload brings new pipeline code
 * (else a changed rule, like the prompt limit, would keep its old value until a restart). Videos already being
 * made finish on the maker that started them. FIRECRAWL_API_KEY is optional: without it there is no research
 * and unsure facts are told as legends.
 */
export function videoMaker(): VideoMaker {
  const kept = holder.shikoVideoMaker;
  if (kept?.builtBy === createShikoVideoMaker) return kept.maker;

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiApiKey) throw new SetupError("GEMINI_API_KEY must be set in the root .env");

  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((model) => model.trim()).filter(Boolean);
  const maker = createShikoVideoMaker({
    geminiApiKey,
    firecrawlApiKey: process.env.FIRECRAWL_API_KEY?.trim() || undefined,
    kokoroPython: kokoroPython(),
    geminiModels: models.length > 0 ? models : undefined,
    outputDir: path.join(repoRoot, "output"),
    cacheDir: path.join(repoRoot, ".cache"),
  });
  holder.shikoVideoMaker = { maker, builtBy: createShikoVideoMaker };
  return maker;
}
