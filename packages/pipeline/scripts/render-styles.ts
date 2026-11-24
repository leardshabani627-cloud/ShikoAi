// pnpm render:styles [sample-id] — renders one sample product (default: aurora-glow-serum) in
// every style to output/styles/<sample>-<style>.mp4, checks each, then puts them side by side
// in output/styles/<sample>-compare.mp4 (left to right in listStyles() order).
import { renderSideBySide } from "@shikoai/renderer";
import { listStyles } from "@shikoai/scenes";
import { SAMPLE_PRODUCTS } from "@shikoai/scenes/samples";
import path from "node:path";
import { renderAndVerify, repoRoot, report } from "./sample-verification";

const outputDir = path.join(repoRoot, "output", "styles");

async function main(): Promise<void> {
  const sampleId = process.argv[2] ?? "aurora-glow-serum";
  const sample = SAMPLE_PRODUCTS.find((candidate) => candidate.id === sampleId);
  if (!sample) throw new Error(`No sample "${sampleId}". Samples: ${SAMPLE_PRODUCTS.map((s) => s.id).join(", ")}`);

  const styles = listStyles();
  const rendered: string[] = [];
  const failed: string[] = [];

  for (const [index, style] of styles.entries()) {
    const id = style.meta.id;
    console.log(`\n[${index + 1}/${styles.length}] ${sample.id} in "${id}" (${style.durationSeconds} s)`);
    const outPath = path.join(outputDir, `${sample.id}-${id}.mp4`);
    const sceneDir = path.join(outputDir, `${sample.id}-${id}-scene`);
    const result = await renderAndVerify(id, "tiktok", sample, outPath, sceneDir).catch((error: unknown) => ({
      problems: [String(error)],
    }));
    if (report(`output/styles/${sample.id}-${id}.mp4`, result.problems)) rendered.push(outPath);
    else failed.push(id);
  }

  if (rendered.length >= 2) {
    const comparePath = path.join(outputDir, `${sample.id}-compare.mp4`);
    await renderSideBySide(rendered, comparePath);
    console.log(`\nSide by side: output/styles/${sample.id}-compare.mp4`);
  }
  if (failed.length > 0) {
    console.error(`\n${failed.length} of ${styles.length} style(s) failed: ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
