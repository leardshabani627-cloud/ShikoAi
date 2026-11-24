// pnpm render:samples [id ...] — renders the sample products in packages/scenes/samples, each in
// its own style, to output/samples/<id>.mp4 and checks each one (see sample-verification.ts).
import { SAMPLE_PRODUCTS } from "@shikoai/scenes/samples";
import path from "node:path";
import { renderAndVerify, repoRoot, report } from "./sample-verification";

const outputDir = path.join(repoRoot, "output", "samples");

async function main(): Promise<void> {
  const wanted = process.argv.slice(2);
  const samples = wanted.length ? SAMPLE_PRODUCTS.filter((s) => wanted.includes(s.id)) : SAMPLE_PRODUCTS;
  if (samples.length === 0) throw new Error(`No sample matches: ${wanted.join(", ")}`);

  const failed: string[] = [];
  for (const [index, sample] of samples.entries()) {
    console.log(`\n[${index + 1}/${samples.length}] ${sample.id} in "${sample.styleId}" (${sample.covers})`);
    const outPath = path.join(outputDir, `${sample.id}.mp4`);
    const sceneDir = path.join(outputDir, `${sample.id}-scene`);
    const result = await renderAndVerify(sample.styleId, "tiktok", sample, outPath, sceneDir).catch((error: unknown) => ({
      problems: [String(error)],
    }));
    if (!report(`output/samples/${sample.id}.mp4`, result.problems)) failed.push(sample.id);
  }

  if (failed.length > 0) {
    console.error(`\n${failed.length} of ${samples.length} sample(s) failed: ${failed.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(`\nAll ${samples.length} sample(s) rendered and checked.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
