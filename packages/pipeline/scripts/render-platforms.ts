// pnpm render:platforms [sample-id] [style-id ...] — renders one sample product (default:
// aurora-glow-serum) in each style as 9:16 (TikTok, Reels, Shorts) and 1:1 (Instagram feed),
// to output/platforms/<sample>-<style>-<portrait|square>.mp4, and checks each one: no text
// overflow or clipping, text inside every safe zone of that frame, the right frame and length.
import { type Platform } from "@shikoai/core";
import { listStyles } from "@shikoai/scenes";
import { SAMPLE_PRODUCTS } from "@shikoai/scenes/samples";
import path from "node:path";
import { renderAndVerify, repoRoot, report } from "./sample-verification";

const outputDir = path.join(repoRoot, "output", "platforms");

/** 9:16 is the same layout for TikTok, Reels and Shorts (checked against all three); 1:1 is the feed. */
const FORMATS: readonly { platform: Platform; label: string }[] = [
  { platform: "tiktok", label: "portrait" },
  { platform: "square", label: "square" },
];

async function main(): Promise<void> {
  const [sampleId = "aurora-glow-serum", ...wantedStyles] = process.argv.slice(2);
  const sample = SAMPLE_PRODUCTS.find((candidate) => candidate.id === sampleId);
  if (!sample) throw new Error(`No sample "${sampleId}". Samples: ${SAMPLE_PRODUCTS.map((s) => s.id).join(", ")}`);

  const styles = listStyles().filter((style) => wantedStyles.length === 0 || wantedStyles.includes(style.meta.id));
  const failed: string[] = [];
  let index = 0;

  for (const style of styles) {
    for (const { platform, label } of FORMATS) {
      index += 1;
      const id = `${sample.id}-${style.meta.id}-${label}`;
      console.log(`\n[${index}/${styles.length * FORMATS.length}] ${sample.id} in "${style.meta.id}", ${label}`);
      const outPath = path.join(outputDir, `${id}.mp4`);
      const result = await renderAndVerify(style.meta.id, platform, sample, outPath, path.join(outputDir, `${id}-scene`)).catch(
        (error: unknown) => ({ problems: [String(error)] }),
      );
      if (!report(`output/platforms/${id}.mp4`, result.problems)) failed.push(id);
    }
  }

  if (failed.length > 0) {
    console.error(`\n${failed.length} render(s) failed: ${failed.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(`\nAll ${index} render(s) passed.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
