import { createShikoVideoMaker, type VideoMaker } from "@shikoai/pipeline";
import path from "node:path";

/** The repo root. Next runs with apps/web as its working directory. */
export const repoRoot = path.resolve(process.cwd(), "../..");

/** A key is missing from the root .env: the app can't read products or write copy. */
export class SetupError extends Error {}

const holder = globalThis as typeof globalThis & { shikoVideoMaker?: VideoMaker };

/**
 * The one video maker for this server, built from the keys in the root .env (loaded by
 * next.config.ts). Kept on globalThis so dev reloads don't build a new one each time.
 */
export function videoMaker(): VideoMaker {
  if (holder.shikoVideoMaker) return holder.shikoVideoMaker;

  const firecrawlApiKey = process.env.FIRECRAWL_API_KEY?.trim();
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  if (!firecrawlApiKey || !geminiApiKey) {
    throw new SetupError("FIRECRAWL_API_KEY and GEMINI_API_KEY must be set in the root .env");
  }

  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((model) => model.trim()).filter(Boolean);
  holder.shikoVideoMaker = createShikoVideoMaker({
    firecrawlApiKey,
    geminiApiKey,
    geminiModels: models.length > 0 ? models : undefined,
    outputDir: path.join(repoRoot, "output"),
    scrapeCacheDir: path.join(repoRoot, ".cache", "scraper"),
  });
  return holder.shikoVideoMaker;
}
