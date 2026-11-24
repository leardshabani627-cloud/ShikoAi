// pnpm scrape:check [--fresh] — reads the five real product pages in real-product-pages.ts and
// reports, for each, the name, price and best photo or the typed error. Passes when at least 4 of 5
// give a name, a price and a photo.
import { REAL_PRODUCT_PAGES } from "./real-product-pages";
import { createScriptReader, summarize } from "./scraper-setup";

const REQUIRED_SUCCESSES = 4;

async function main(): Promise<void> {
  const reader = createScriptReader({ fresh: process.argv.includes("--fresh") });
  if (!reader) {
    process.exitCode = 1;
    return;
  }

  let successes = 0;
  for (const [index, page] of REAL_PRODUCT_PAGES.entries()) {
    console.log(`\n[${index + 1}/${REAL_PRODUCT_PAGES.length}] ${page.platform}\n  ${page.url}`);
    const startedAt = performance.now();
    const result = await reader.read(page.url);
    const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
    console.log(`  ${summarize(result)}  [${seconds} s]`);
    if (result.ok) successes += 1;
  }

  const passed = successes >= REQUIRED_SUCCESSES;
  console.log(`\n${successes} of ${REAL_PRODUCT_PAGES.length} pages gave a name, price and photo (${passed ? "pass" : "FAIL"}: need ${REQUIRED_SUCCESSES}).`);
  if (!passed) process.exitCode = 1;
}

void main();
