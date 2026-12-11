import { describe, expect, it } from "vitest";
import { KitManifestSchema, type KitManifest } from "./kit-manifest";
import { shotListSchemaFor, type Shot } from "./shot-list";

const manifest: KitManifest = KitManifestSchema.parse({
  sets: {
    "ridge-rider": {
      about: "a rider on a ridge",
      cameras: [{ name: "push-in", about: "slow push" }],
      safeCamera: "push-in",
      moods: ["sunset", "night"],
      actors: [{ name: "hero", about: "silhouette" }],
      options: { flag: ["red-eagle", "none"] },
    },
    castle: {
      about: "a castle on a peak",
      cameras: [{ name: "orbit-aerial", about: "orbit" }],
      safeCamera: "orbit-aerial",
      moods: ["sunset"],
      actors: [],
      options: {},
    },
  },
  overlays: [{ name: "date", about: "a date tag" }],
  fallback: { set: "ridge-rider", camera: "push-in" },
});

const shot = (over: Partial<Shot> = {}): Shot => ({
  cueLine: 1,
  cueWord: "The",
  set: "ridge-rider",
  camera: "push-in",
  mood: "sunset",
  actors: ["hero"],
  options: {},
  letterbox: false,
  ...over,
});

const schema = shotListSchemaFor(manifest);
const four = (last: Partial<Shot> = {}) => ({
  shots: [shot(), shot({ cueLine: 2 }), shot({ cueLine: 3, set: "castle", camera: "orbit-aerial", actors: [] }), shot({ cueLine: 4, ...last })],
});

describe("shotListSchemaFor", () => {
  it("accepts a list that only uses the kit", () => {
    expect(schema.safeParse(four()).success).toBe(true);
  });

  it("rejects an unknown set", () => {
    const result = schema.safeParse(four({ set: "space" }));
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain('unknown set \\"space\\"');
  });

  it("rejects a camera that belongs to another set", () => {
    expect(schema.safeParse(four({ camera: "orbit-aerial" })).success).toBe(false);
  });

  it("rejects an actor, mood, option or overlay the set doesn't have", () => {
    expect(schema.safeParse(four({ actors: ["dragon"] })).success).toBe(false);
    expect(schema.safeParse(four({ mood: "storm" })).success).toBe(false);
    expect(schema.safeParse(four({ options: { flag: "blue" } })).success).toBe(false);
    expect(schema.safeParse(four({ overlay: { kind: "map", text: "x" } })).success).toBe(false);
  });

  it("rejects fewer than 4 shots, a first shot after line 1, and lines going backwards", () => {
    expect(schema.safeParse({ shots: [shot(), shot(), shot()] }).success).toBe(false);
    expect(schema.safeParse({ shots: four().shots.map((s) => ({ ...s, cueLine: s.cueLine + 1 })) }).success).toBe(false);
    expect(schema.safeParse(four({ cueLine: 1 })).success).toBe(false);
  });
});

describe("KitManifestSchema", () => {
  it("rejects a safe camera that is not one of the set's cameras", () => {
    const broken: KitManifest = JSON.parse(JSON.stringify(manifest));
    broken.sets.castle!.safeCamera = "nope";
    expect(KitManifestSchema.safeParse(broken).success).toBe(false);
  });
});
