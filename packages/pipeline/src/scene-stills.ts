import { readdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const roundOf = (folder: string) => Number(/^stills-(\d+)$/.exec(folder)?.[1] ?? 0);
const isFrame = (file: string) => /^frame-\d+.*\.png$/.test(file);

/**
 * The scene stills of a job so far: one PNG per shot from the still check
 * (`<outputDir>/<jobId>/stills-<n>/frame-*.png`), in shot order. Empty before the check has run.
 * Takes the newest round that is complete: one still being written (fewer frames than an older
 * round) is skipped, so the stills shown never blink out between rounds.
 */
export async function listSceneStills(outputDir: string, jobId: string): Promise<string[]> {
  if (!z.uuid().safeParse(jobId).success) return [];
  const jobDir = path.join(outputDir, jobId);
  const folders = await readdir(jobDir).catch(() => [] as string[]);
  const rounds = folders.filter((folder) => roundOf(folder) > 0).sort((a, b) => roundOf(b) - roundOf(a));
  const listed = await Promise.all(
    rounds.map(async (round) => ({
      round,
      files: (await readdir(path.join(jobDir, round)).catch(() => [] as string[])).filter(isFrame).sort(),
    })),
  );

  const most = Math.max(0, ...listed.map(({ files }) => files.length));
  const complete = listed.find(({ files }) => files.length > 0 && files.length === most);
  if (!complete) return [];
  return complete.files.map((file) => path.join(jobDir, complete.round, file));
}
