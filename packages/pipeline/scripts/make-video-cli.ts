// pnpm make-video <product-url> [--platform tiktok|reels|shorts|square] [--lang sq|en] [--style clean|bold|luxury] [--fresh]
// One command from a product link to a finished video: output/<jobId>.mp4 plus output/<jobId>.json
// with every input. Prints each step as it happens. --fresh reads the page again instead of the 24 h cache.
import { MakeVideoRequestSchema, type MakeVideoRequest, type VideoJob, type VideoJobEvent } from "@shikoai/core";
import path from "node:path";
import { z } from "zod";
import { createShikoVideoMaker } from "../src/index";
import { flagValue, positionalArgs, readApiKeys, repoRoot } from "./cli-setup";

const USAGE =
  "Usage: pnpm make-video <product-url> [--platform tiktok|reels|shorts|square] [--lang sq|en] [--style clean|bold|luxury] [--fresh]";
const FLAGS_WITH_VALUES = ["platform", "lang", "style"];

function parseRequest(args: readonly string[]): MakeVideoRequest | string {
  const [url] = positionalArgs(args, FLAGS_WITH_VALUES);
  if (!url) return USAGE;

  const parsed = MakeVideoRequestSchema.safeParse({
    url,
    platform: flagValue(args, "platform") ?? "tiktok",
    lang: flagValue(args, "lang") ?? "sq",
    styleId: flagValue(args, "style"),
  });
  return parsed.success ? parsed.data : `${z.prettifyError(parsed.error)}\n${USAGE}`;
}

function describeEvent(event: VideoJobEvent): string {
  switch (event.type) {
    case "scraping":
      return `… scraping   ${event.url}`;
    case "writing":
      return `… writing    copy (${event.lang}) for ${event.productName}`;
    case "rendering":
      return `… rendering  ${event.styleId} (picked by ${event.styleChosenBy === "ai" ? "the AI" : "you"}) for ${event.platform}`;
    case "done":
      return `✓ done       ${path.relative(repoRoot, event.videoPath)}`;
    case "failed":
      return `✗ failed     while ${event.error.step}: ${event.error.code ? `${event.error.code}: ` : ""}${event.error.message}`;
  }
}

/** One line per event, with the seconds since the start. */
function printEvent(event: VideoJobEvent, startedAt: number): void {
  const seconds = `${((Date.now() - startedAt) / 1000).toFixed(1)}s`.padStart(6);
  console.log(`${seconds}  ${describeEvent(event)}`);
}

function printSummary(job: VideoJob, jobPath: string): void {
  if (job.copy) {
    const { slogan, brandColor } = job.copy.copy;
    const by = job.copy.source === "model" ? (job.copy.model ?? "the model") : "safe default";
    console.log(`\n  slogan   ${slogan}  (${by})`);
    console.log(`  style    ${job.styleId} · ${brandColor}`);
  }
  if (job.video) {
    const { width, height, durationSeconds, sizeBytes } = job.video;
    console.log(`  video    ${width}x${height} · ${durationSeconds.toFixed(1)} s · ${(sizeBytes / 1e6).toFixed(1)} MB`);
  }
  console.log(`  job      ${path.relative(repoRoot, jobPath)}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const request = parseRequest(args);
  const keys = readApiKeys();
  if (typeof request === "string" || typeof keys === "string") {
    console.error(typeof request === "string" ? request : keys);
    process.exitCode = 1;
    return;
  }

  const maker = createShikoVideoMaker({
    firecrawlApiKey: keys.firecrawl,
    geminiApiKey: keys.gemini,
    geminiModels: keys.geminiModels,
    outputDir: path.join(repoRoot, "output"),
    scrapeCacheDir: args.includes("--fresh") ? undefined : path.join(repoRoot, ".cache", "scraper"),
  });
  const startedAt = Date.now();
  const result = await maker.makeVideo(request, { onEvent: (event) => printEvent(event, startedAt) });

  printSummary(result.job, result.jobPath);
  if (!result.ok) process.exitCode = 2;
}

void main();
