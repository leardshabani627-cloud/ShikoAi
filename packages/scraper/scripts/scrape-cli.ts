// pnpm scrape <product-url> [--fresh]
// Reads one product page with Firecrawl and prints the Product (or the typed error) as JSON.
// Results are cached for 24 h in .cache/scraper; --fresh skips the cache.
import { createScriptReader, summarize } from "./scraper-setup";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const fresh = args.includes("--fresh");
  const url = args.find((arg) => !arg.startsWith("--"));
  if (!url) {
    console.error("Usage: pnpm scrape <product-url> [--fresh]");
    process.exitCode = 1;
    return;
  }

  const reader = createScriptReader({ fresh });
  if (!reader) {
    process.exitCode = 1;
    return;
  }

  const result = await reader.read(url);
  console.log(JSON.stringify(result, null, 2));
  console.log(`\n${summarize(result)}`);
  if (!result.ok) process.exitCode = 2;
}

void main();
