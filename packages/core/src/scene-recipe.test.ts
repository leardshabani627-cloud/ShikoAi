import { describe, expect, it } from "vitest";
import { KitManifestSchema } from "./kit-manifest";
import { manifestWithPlaces, scenePlanSchemaFor, type ScenePlan } from "./scene-recipe";
import { kitProblems, type Shot } from "./shot-list";

const MOVES = ["establishing", "push-in", "pull-out", "orbit", "crane-up", "crane-down", "fly-over", "truck-left", "truck-right", "low-angle", "top-down", "close-up", "follow"];

const manifest = KitManifestSchema.parse({
  sets: {
    "title-void": { about: "black", cameras: [{ name: "push", about: "push" }], safeCamera: "push", moods: ["night"], actors: [], options: {} },
  },
  overlays: [{ name: "date", about: "a date tag" }],
  fallback: { set: "title-void", camera: "push" },
  parts: [
    { name: "building", about: "a block of flats" },
    { name: "flag", about: "a flag" },
    { name: "sign", about: "a sign with text" },
  ],
  moves: MOVES.map((name) => ({ name, about: name })),
});

const plan = (items: unknown[] = []): ScenePlan =>
  ({
    places: [
      {
        id: "place-1",
        about: "Prishtina at night",
        ground: { kind: "asphalt", hills: 0 },
        sky: "night",
        items: [
          { kind: "part", name: "building", id: "tower", x: 0, z: 0, repeat: { pattern: "grid", count: 24, spread: 80 } },
          { kind: "shape", name: "box", x: 20, z: 10, size: [4, 2, 4], color: "#cc3333" },
          ...items,
        ],
      },
    ],
  }) as ScenePlan;

const problemsOf = (value: unknown) => {
  const result = scenePlanSchemaFor(manifest).safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("scene recipe", () => {
  it("accepts a small city plan", () => {
    expect(problemsOf(plan())).toEqual([]);
  });

  it("rejects an unknown part", () => {
    expect(problemsOf(plan([{ kind: "part", name: "spaceship", x: 0, z: 0 }])).join("\n")).toContain('unknown part "spaceship"');
  });

  it("counts group instances against the limit", () => {
    const big = Array.from({ length: 6 }, () => ({ kind: "part", name: "building", x: 0, z: 0, repeat: { pattern: "scatter", count: 400, spread: 100 } }));
    expect(problemsOf(plan(big)).join("\n")).toContain("2425 instances (max 2000)");
  });

  it("rejects a seventh text", () => {
    const signs = Array.from({ length: 7 }, (_, i) => ({ kind: "part", name: "sign", x: i * 5, z: 0, text: "NEWBORN" }));
    expect(problemsOf(plan(signs)).join("\n")).toContain("7 texts (max 6)");
  });

  it("turns places into sets", () => {
    const parsed = scenePlanSchemaFor(manifest).parse(plan());
    const set = manifestWithPlaces(manifest, parsed).sets["place-1"];
    expect(set?.safeCamera).toBe("establishing");
    expect(set?.options.target).toEqual(["center", "tower"]);
    expect(set?.moods).toEqual(["night"]);
    expect(set?.cameras.map((c) => c.name)).toEqual(MOVES);
  });

  it("rejects a target the place doesn't have", () => {
    const withPlaces = manifestWithPlaces(manifest, scenePlanSchemaFor(manifest).parse(plan()));
    const shot: Shot = { cueLine: 1, cueWord: "In", set: "place-1", camera: "orbit", mood: "night", actors: [], options: { target: "bridge" }, letterbox: false };
    expect(kitProblems(shot, withPlaces)).toEqual(['set place-1 has no option target="bridge"']);
  });
});
