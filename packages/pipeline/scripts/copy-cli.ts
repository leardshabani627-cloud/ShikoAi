// pnpm copy <product-url> [--lang sq|en] [--fresh]
// Reads the product page with Firecrawl (cached 24 h in .cache/scraper; --fresh skips the cache),
// then asks Gemini for the slogan, short description, style and brand colour, and prints them.
// GEMINI_MODEL in .env picks other models, comma-separated, in the order to try them.
import { GoogleGenAI } from "@google/genai";
import { CopyLanguageSchema, type CopyLanguage, type CopyResult } from "@shikoai/core";
import { createCopywriter, createGeminiCopyModel } from "@shikoai/copywriter";
import { listStyles } from "@shikoai/scenes";
import { createFileScrapeCache, createFirecrawlPageSource, createProductReader } from "@shikoai/scraper";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const USAGE = "Usage: pnpm copy <product-url> [--lang sq|en] [--fresh]";

interface CopyArgs {
  url: string;
  language: CopyLanguage;
  fresh: boolean;
}

function parseArgs(args: readonly string[]): CopyArgs | string {
  const langIndex = args.findIndex((arg) => arg === "--lang");
  const langValue = langIndex >= 0 ? args[langIndex + 1] : args.find((arg) => arg.startsWith("--lang="))?.slice(7);
  const language = CopyLanguageSchema.safeParse(langValue ?? "sq");
  if (!language.success) return `--lang must be "sq" or "en", not "${langValue}".\n${USAGE}`;

  const url = args.find((arg, index) => !arg.startsWith("--") && index !== langIndex + 1);
  if (!url) return USAGE;
  return { url, language: language.data, fresh: args.includes("--fresh") };
}

/** Both keys from the root .env, or the names of the ones that are missing. Values are never printed. */
function readKeys(): { firecrawl: string; gemini: string } | string[] {
  const envFile = path.join(repoRoot, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const firecrawl = process.env.FIRECRAWL_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (firecrawl && gemini) return { firecrawl, gemini };
  return [firecrawl ? "" : "FIRECRAWL_API_KEY", gemini ? "" : "GEMINI_API_KEY"].filter(Boolean);
}

/** GEMINI_MODEL="a,b" gives ["a", "b"]; unset gives undefined, so the copywriter's free models are used. */
function modelsFromEnv(): string[] | undefined {
  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((model) => model.trim()).filter(Boolean);
  return models.length > 0 ? models : undefined;
}

function describe(result: CopyResult): string {
  const { slogan, shortDescription, styleId, brandColor } = result.copy;
  const head =
    result.source === "model"
      ? `✓ Written by ${result.model ?? "the model"} (attempt ${result.attempts})`
      : "⚠ Safe default copy: no usable answer from the model";
  const problems = result.problems.map((problem) => `  ✗ ${problem}`);
  const lines = [`  slogan            ${slogan}`, `  shortDescription  ${shortDescription}`, `  styleId           ${styleId}`, `  brandColor        ${brandColor}`];
  return [head, ...problems, ...lines].join("\n");
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (typeof args === "string") {
    console.error(args);
    process.exitCode = 1;
    return;
  }
  const keys = readKeys();
  if (Array.isArray(keys)) {
    const verb = keys.length > 1 ? "are" : "is";
    console.error(`${keys.join(" and ")} ${verb} not set. Add the key to .env at the repo root (see .env.example).`);
    process.exitCode = 1;
    return;
  }

  const reader = createProductReader({
    source: createFirecrawlPageSource(keys.firecrawl),
    cache: args.fresh ? undefined : createFileScrapeCache({ dir: path.join(repoRoot, ".cache", "scraper") }),
  });
  const read = await reader.read(args.url);
  if (!read.ok) {
    console.error(`✗ ${read.error.code}: ${read.error.message}`);
    process.exitCode = 2;
    return;
  }

  const { product } = read;
  const copywriter = createCopywriter({
    model: createGeminiCopyModel(new GoogleGenAI({ apiKey: keys.gemini }), { models: modelsFromEnv() }),
    styles: listStyles().map((style) => style.meta),
  });
  const result = await copywriter.write({ product, language: args.language });

  console.log(JSON.stringify({ product: { name: product.name, price: product.price, currency: product.currency }, ...result }, null, 2));
  console.log(`\n${product.name} · ${product.price} ${product.currency} · ${args.language}\n${describe(result)}`);
  if (result.source === "fallback") process.exitCode = 3;
}

void main();
