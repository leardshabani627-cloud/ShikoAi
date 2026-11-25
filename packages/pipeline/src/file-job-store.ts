import { VideoJobSchema, type VideoJobStore } from "@shikoai/core";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

/** Saves each job as `<dir>/<jobId>.json`, checked against VideoJobSchema first. */
export function createFileJobStore(dir: string): VideoJobStore {
  return {
    async save(job) {
      const record = VideoJobSchema.parse(job);
      await mkdir(dir, { recursive: true });
      const file = path.resolve(dir, `${record.id}.json`);
      await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
      return file;
    },
    async load(jobId) {
      // Only a UUID can name a job, so a request can never point outside `dir`.
      if (!z.uuid().safeParse(jobId).success) return undefined;
      const text = await readFile(path.resolve(dir, `${jobId}.json`), "utf8").catch(() => undefined);
      if (text === undefined) return undefined;
      return VideoJobSchema.parse(JSON.parse(text));
    },
  };
}
