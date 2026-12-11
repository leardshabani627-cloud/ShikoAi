import { ResearchSchema, type Research } from "@shikoai/core";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const DAY_MS = 24 * 60 * 60 * 1000;
const EntrySchema = z.object({ savedAt: z.number(), research: ResearchSchema });

/** Research for the same prompt is reused for 24 hours, so a retry costs no Firecrawl credits. */
export interface ResearchCache {
  get(prompt: string): Promise<Research | undefined>;
  set(prompt: string, research: Research): Promise<void>;
}

export function createFileResearchCache(dir: string, now: () => number = Date.now): ResearchCache {
  const file = (prompt: string) => path.join(dir, `${createHash("sha256").update(prompt.trim().toLowerCase()).digest("hex").slice(0, 24)}.json`);
  return {
    async get(prompt) {
      try {
        const entry = EntrySchema.parse(JSON.parse(await readFile(file(prompt), "utf8")));
        return now() - entry.savedAt < DAY_MS ? entry.research : undefined;
      } catch {
        return undefined;
      }
    },
    async set(prompt, research) {
      await mkdir(dir, { recursive: true });
      await writeFile(file(prompt), JSON.stringify({ savedAt: now(), research }), "utf8");
    },
  };
}
