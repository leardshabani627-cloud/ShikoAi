import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createFileJobStore } from "./file-job-store";

const job = {
  id: "5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f",
  status: "failed" as const,
  createdAt: "2026-11-24T10:00:00.000Z",
  request: { url: "https://shop.example.com/p/1", platform: "tiktok" as const, lang: "sq" as const },
  error: { step: "scraping" as const, code: "BLOCKED", message: "The shop refused" },
  events: [],
};

describe("file job store", () => {
  it("writes the job as <dir>/<jobId>.json and returns the path", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "shikoai-jobs-"));

    const file = await createFileJobStore(dir).save(job);

    expect(file).toBe(path.resolve(dir, `${job.id}.json`));
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(job);
  });

  it("refuses a record that doesn't match VideoJobSchema", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "shikoai-jobs-"));

    await expect(createFileJobStore(dir).save({ ...job, status: "paused" as "failed" })).rejects.toThrow();
  });
});

describe("file job store, loading", () => {
  it("loads a saved job back, and finds nothing for an unknown or non-UUID id", async () => {
    const store = createFileJobStore(mkdtempSync(path.join(tmpdir(), "shikoai-jobs-")));
    await store.save(job);

    expect(await store.load(job.id)).toEqual(job);
    expect(await store.load("0f8fad5b-d9cb-469f-a165-70867728950e")).toBeUndefined();
    expect(await store.load("../package")).toBeUndefined();
  });
});
