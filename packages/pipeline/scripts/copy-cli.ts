// pnpm copy <product-url> [--lang sq|en] [--fresh]
// Reads the product page with Firecrawl (cached 24 h in .cache/scraper; --fresh skips the cache),
// then asks Gemini for the slogan, short description, style and brand colour, and prints them.
// GEMINI_MODEL in .env picks other models, comma-separated, in the order to try them.
import { GoogleGenAI } from "@google/genai";
import { CopyLanguageSchema, type CopyLanguage, type CopyResult } from "@shikoai/core";
import { createCopywriter, createGeminiCopyModel } from "@shikoai/copywriter";
import { listStyles } from "@shikoai/scenes";
import { createFileScrapeCache, createFirecrawlPageSource, createProductReader } from "@shikoai/scraper";
import path from "node:path";
import { flagValue, positionalArgs, readApiKeys, repoRoot } from "./cli-setup";

const USAGE = "Usage: pnpm copy <product-url> [--lang sq|en] [--fresh]";

interface CopyArgs {
  url: string;
  language: CopyLanguage;
  fresh: boolean;
}

function parseArgs(args: readonly string[]): CopyArgs | string {
  const langValue = flagValue(args, "lang");
  const language = CopyLanguageSchema.safeParse(langValue ?? "sq");
  if (!language.success) return `--lang must be "sq" or "en", not "${langValue}".\n${USAGE}`;

  const [url] = positionalArgs(args, ["lang"]);
  if (!url) return USAGE;
  return { url, language: language.data, fresh: args.includes("--fresh") };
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
  const keys = readApiKeys();
  if (typeof keys === "string") {
    console.error(keys);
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
    model: createGeminiCopyModel(new GoogleGenAI({ apiKey: keys.gemini }), { models: keys.geminiModels }),
    styles: listStyles().map((style) => style.meta),
  });
  const result = await copywriter.write({ product, language: args.language });

  console.log(JSON.stringify({ product: { name: product.name, price: product.price, currency: product.currency }, ...result }, null, 2));
  console.log(`\n${product.name} · ${product.price} ${product.currency} · ${args.language}\n${describe(result)}`);
  if (result.source === "fallback") process.exitCode = 3;
}

void main();
