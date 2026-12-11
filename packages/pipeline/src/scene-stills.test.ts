import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listSceneStills } from "./scene-stills";

const jobId = "7d0b1c1e-3f7a-4c55-9a51-2b0f4d3c9a10";

async function outputWith(files: Record<string, string[]>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "shiko-stills-"));
  for (const [folder, names] of Object.entries(files)) {
    await mkdir(path.join(dir, jobId, folder), { recursive: true });
    for (const name of names) await writeFile(path.join(dir, jobId, folder, name), "png");
  }
  return dir;
}

describe("listSceneStills", () => {
  it("lists the frames of the latest check round, in shot order, without the contact sheet", async () => {
    const dir = await outputWith({
      "stills-1": ["frame-00-at-1.2s.png", "frame-01-at-4s.png"],
      "stills-2": ["frame-01-at-4s.png", "contact-sheet.jpg", "frame-00-at-1.2s.png", "frame-10-at-28s.png"],
    });
    const stills = await listSceneStills(dir, jobId);
    expect(stills.map((file) => path.basename(file))).toEqual(["frame-00-at-1.2s.png", "frame-01-at-4s.png", "frame-10-at-28s.png"]);
    expect(stills.every((file) => file.includes(`${jobId}${path.sep}stills-2`))).toBe(true);
  });

  it("keeps showing the last full round while a new round is still being written", async () => {
    const dir = await outputWith({
      "stills-1": ["frame-00-at-1.2s.png", "frame-01-at-4s.png"],
      "stills-2": [],
    });
    const stills = await listSceneStills(dir, jobId);
    expect(stills).toHaveLength(2);
    expect(stills.every((file) => file.includes(`${jobId}${path.sep}stills-1`))).toBe(true);
  });

  it("is empty before the check has run, and for an id that is not a job id", async () => {
    const dir = await outputWith({ scene: [] });
    expect(await listSceneStills(dir, jobId)).toEqual([]);
    expect(await listSceneStills(dir, "../../etc")).toEqual([]);
  });
});
