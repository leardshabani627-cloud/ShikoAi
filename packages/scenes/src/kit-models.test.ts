import { scenePlanSchemaFor, type CompositionInput, type ScenePlan } from "@shikoai/core";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { compositionData } from "./composition-builder";
import { copyModels, kitDir, loadKitManifest } from "./kit-files";

const manifest = loadKitManifest();

/** The image files a .glb points to (Kenney packs keep their colours in Textures/colormap.png). */
function imagesOf(file: string): string[] {
  const buffer = readFileSync(file);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString("utf8")) as { images?: { uri?: string }[] };
  return (json.images ?? []).flatMap((image) => (image.uri ? [image.uri] : []));
}

describe("the model catalogue", () => {
  it("has every file and texture it names, and nothing it doesn't", () => {
    const named = new Set(manifest.models.flatMap((model) => model.files));
    for (const file of named) {
      const full = path.join(kitDir(), "models", file);
      expect(existsSync(full), file).toBe(true);
      for (const uri of imagesOf(full)) expect(existsSync(path.join(path.dirname(full), uri)), `${file} → ${uri}`).toBe(true);
    }
    const onDisk = readdirSync(path.join(kitDir(), "models"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".glb"));
    expect(onDisk.map((f) => f.replace(/\\/g, "/")).sort()).toEqual([...named].sort());
  });

  it("keeps model names apart from part names, and says each model's real size", () => {
    const parts = new Set(manifest.parts.map((part) => part.name));
    expect(manifest.models.filter((model) => parts.has(model.name))).toEqual([]);
    for (const model of manifest.models) expect(model.about, model.name).toMatch(/\d m (tall|long)$/);
    expect(manifest.models.length).toBeGreaterThan(150);
    expect(manifest.models.filter((model) => model.animated).map((model) => model.name)).toContain("woman");
  });
});

const plan = (items: unknown[]): ScenePlan =>
  scenePlanSchemaFor(manifest).parse({ places: [{ id: "place-1", about: "a café", ground: { kind: "floor" }, sky: "day", items }] });

const input = (places: ScenePlan): CompositionInput => ({
  script: { title: "Café", hook: "Coffee.", lines: [{ display: "x", spoken: "x" }], claims: [], caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] }, mood: "day", fiction: true },
  voice: { wavPath: "v.wav", words: [{ w: "Coffee.", s: 0.2, e: 0.8, line: 1 }], segments: [{ start: 0.2, end: 0.8, text: "Coffee." }], durationSeconds: 2 },
  shots: { shots: [{ cueLine: 1, cueWord: "Coffee", set: "place-1", camera: "establishing", mood: "day", actors: [], options: { target: "center" }, letterbox: false }] },
  hits: {},
  seconds: 10,
  places,
});

describe("models in a composition", () => {
  let dir = "";
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  it("hands the kit only the models the places use", () => {
    const data = compositionData(input(plan([{ kind: "model", name: "coffee-cup", x: 0, z: 0 }, { kind: "model", name: "woman", x: 2, z: 0, action: "sit" }])));
    expect(Object.keys(data.MODELS ?? {}).sort()).toEqual(["coffee-cup", "woman"]);
    expect(data.MODELS?.woman).toMatchObject({ animated: true, turn: 0 });
    expect(data.MODELS?.["coffee-cup"]?.files).toEqual(["food/cup-coffee.glb"]);
    expect(compositionData(input(plan([{ kind: "shape", name: "box", x: 0, z: 0 }]))).MODELS).toBeUndefined();
  });

  it("copies only the used files, with their pack's textures", async () => {
    dir = mkdtempSync(path.join(tmpdir(), "shiko-models-"));
    const used = manifest.models.filter((model) => model.name === "coffee-cup" || model.name === "sedan");
    await copyModels(dir, used);
    const copied = readdirSync(path.join(dir, "models"), { recursive: true, encoding: "utf8" }).map((f) => f.replace(/\\/g, "/")).sort();
    expect(copied).toEqual(["cars", "cars/Textures", "cars/Textures/colormap.png", "cars/sedan.glb", "food", "food/Textures", "food/Textures/colormap.png", "food/cup-coffee.glb"]);
  });
});
