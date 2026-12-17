import { describe, expect, it } from "vitest";
import { KitManifestSchema } from "./kit-manifest";
import { MODEL_ACTIONS, MODEL_LIMITS } from "./kit-model";
import { scenePlanSchemaFor, usedModels, type ScenePlan } from "./scene-recipe";

const manifest = KitManifestSchema.parse({
  sets: { "title-void": { about: "black", cameras: [{ name: "push", about: "push" }], safeCamera: "push", moods: ["night"], actors: [], options: {} } },
  overlays: [{ name: "date", about: "a date tag" }],
  fallback: { set: "title-void", camera: "push" },
  parts: [{ name: "building", about: "a block of flats" }],
  moves: [{ name: "establishing", about: "wide" }],
  models: [
    { name: "oak-tree", about: "a leafy tree", files: ["nature/tree_oak.glb", "nature/tree_fat.glb"], scale: 6.5 },
    { name: "man", about: "a man", files: ["people/character-male-a.glb"], scale: 2.25, animated: true },
    { name: "astronaut", about: "an astronaut", files: ["space/astronautA.glb"], scale: 2.3, turn: 180 },
  ],
});

const plan = (items: unknown[]): ScenePlan =>
  ({ places: [{ id: "place-1", about: "a park", ground: { kind: "grass" }, sky: "day", items }] }) as ScenePlan;

const problemsOf = (value: unknown) => {
  const result = scenePlanSchemaFor(manifest).safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("kit models", () => {
  it("reads the catalogue with defaults: no turn, not animated", () => {
    expect(manifest.models.map((model) => [model.name, model.turn, model.animated])).toEqual([
      ["oak-tree", 0, false],
      ["man", 0, true],
      ["astronaut", 180, false],
    ]);
  });

  it("rejects a catalogue entry without files or with a bad scale", () => {
    const base = { sets: {}, overlays: [{ name: "a", about: "a" }], fallback: { set: "x", camera: "y" } };
    const bad = KitManifestSchema.safeParse({ ...base, models: [{ name: "tree", about: "a tree", files: [], scale: 0 }] });
    expect(bad.success).toBe(false);
  });

  it("accepts a model item, with an action for a person", () => {
    expect(problemsOf(plan([{ kind: "model", name: "oak-tree", x: 0, z: 0 }, { kind: "model", name: "man", x: 4, z: 2, action: "walk" }]))).toEqual([]);
    expect(MODEL_ACTIONS).toContain("walk");
  });

  it("rejects an unknown model and an unknown action", () => {
    expect(problemsOf(plan([{ kind: "model", name: "dragon", x: 0, z: 0 }])).join("\n")).toContain('unknown model "dragon"');
    expect(problemsOf(plan([{ kind: "model", name: "man", x: 0, z: 0, action: "moonwalk" }]))).not.toEqual([]);
  });

  it("caps model copies and animated people per place, so a render stays quick", () => {
    const forest = { kind: "model", name: "oak-tree", x: 0, z: 0, repeat: { pattern: "scatter", count: MODEL_LIMITS.copies + 1, spread: 100 } };
    expect(problemsOf(plan([forest])).join("\n")).toContain(`${MODEL_LIMITS.copies + 1} model copies (max ${MODEL_LIMITS.copies})`);
    const crowd = { kind: "model", name: "man", x: 0, z: 0, action: "idle", repeat: { pattern: "scatter", count: MODEL_LIMITS.people + 1, spread: 20 } };
    expect(problemsOf(plan([crowd])).join("\n")).toContain(`${MODEL_LIMITS.people + 1} animated people (max ${MODEL_LIMITS.people})`);
  });

  it("lists the catalogue entries a plan uses, once each", () => {
    const parsed = scenePlanSchemaFor(manifest).parse(
      plan([{ kind: "model", name: "oak-tree", x: 0, z: 0 }, { kind: "model", name: "oak-tree", x: 9, z: 0 }, { kind: "part", name: "building", x: 20, z: 0 }]),
    );
    expect(usedModels(parsed, manifest).map((model) => model.name)).toEqual(["oak-tree"]);
    expect(usedModels(undefined, manifest)).toEqual([]);
  });
});
