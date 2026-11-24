// Shared by the scraper scripts: reads the root .env and builds a cached Firecrawl product reader.
import type { ProductReader, ProductReadResult } from "@shikoai/core";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createFileScrapeCache, createFirecrawlPageSource, createProductReader } from "../src/index";

export const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));

/** The reader the scripts use: Firecrawl, with results cached for 24 h in .cache/scraper (unless `fresh`). */
export function createScriptReader(options: { fresh: boolean }): ProductReader | null {
  const envFile = path.join(repoRoot, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
  if (!apiKey) {
    console.error("FIRECRAWL_API_KEY is not set. Copy .env.example to .env at the repo root and add your Firecrawl key.");
    return null;
  }

  return createProductReader({
    source: createFirecrawlPageSource(apiKey),
    cache: options.fresh ? undefined : createFileScrapeCache({ dir: path.join(repoRoot, ".cache", "scraper") }),
  });
}

/** One line per result: the product's name, price and photo, or the error code and why. */
export function summarize(result: ProductReadResult): string {
  if (!result.ok) return `✗ ${result.error.code}: ${result.error.message}`;

  const { name, price, currency, images } = result.product;
  const cached = result.fromCache ? " (cached)" : "";
  return `✓ ${name} · ${price} ${currency} · ${images[0]}${cached}`;
}
