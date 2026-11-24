import { PRODUCT_READ_ERROR_CODES, ProductSchema, type ProductReadResult } from "@shikoai/core";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

/** Remembers what reading a URL gave, so the same page isn't scraped (and paid for) twice a day. */
export interface ScrapeCache {
  get(url: string): Promise<ProductReadResult | undefined>;
  set(url: string, result: ProductReadResult): Promise<void>;
}

export interface FileScrapeCacheOptions {
  dir: string;
  /** How long an entry counts. Default 24 hours. */
  ttlMs?: number;
  /** The clock, for tests. */
  now?: () => number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const CachedEntrySchema = z.object({
  url: z.string(),
  savedAt: z.number(),
  result: z.discriminatedUnion("ok", [
    z.object({ ok: z.literal(true), product: ProductSchema, fromCache: z.boolean() }),
    z.object({
      ok: z.literal(false),
      error: z.object({ code: z.enum(PRODUCT_READ_ERROR_CODES), message: z.string(), url: z.string() }),
    }),
  ]),
});

/** A cache of one JSON file per URL in `dir`. Unreadable or expired entries count as missing. */
export function createFileScrapeCache(options: FileScrapeCacheOptions): ScrapeCache {
  const ttlMs = options.ttlMs ?? DAY_MS;
  const now = options.now ?? Date.now;
  const fileFor = (url: string) => path.join(options.dir, `${createHash("sha256").update(url).digest("hex").slice(0, 32)}.json`);

  return {
    async get(url) {
      const raw = await readFile(fileFor(url), "utf8").catch(() => null);
      if (raw === null) return undefined;

      const entry = CachedEntrySchema.safeParse(safeJson(raw));
      if (!entry.success || entry.data.url !== url) return undefined;
      if (now() - entry.data.savedAt > ttlMs) return undefined;
      return entry.data.result;
    },
    async set(url, result) {
      await mkdir(options.dir, { recursive: true });
      await writeFile(fileFor(url), JSON.stringify({ url, savedAt: now(), result }, null, 2), "utf8");
    },
  };
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
