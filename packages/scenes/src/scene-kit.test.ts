import { scenePlanSchemaFor, type CompositionInput, type ScenePlan, type Shot } from "@shikoai/core";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compositionData, dataScript } from "./composition-builder";
import { compositionHtml } from "./composition-html";
import { kitDir, loadKitManifest } from "./kit-files";

describe("the kit manifest", () => {
  const manifest = loadKitManifest();

  it("parses, and every set has a file that defines each of its cameras", () => {
    for (const [name, set] of Object.entries(manifest.sets)) {
      const source = readFileSync(path.join(kitDir(), "sets", `${name}.js`), "utf8");
      for (const camera of set.cameras) expect(source, `${name} → ${camera.name}`).toMatch(new RegExp(`"?${camera.name}"?\\s*[:(]`));
    }
  });

  it("registers every set in the frame loop", () => {
    const main = readFileSync(path.join(kitDir(), "engine", "main.js"), "utf8");
    for (const name of Object.keys(manifest.sets)) expect(main).toContain(`sets/${name}.js`);
  });

  it("lists every part the kit draws, and only those", () => {
    const index = readFileSync(path.join(kitDir(), "builder", "parts", "index.js"), "utf8");
    const block = index.slice(index.indexOf("export const PARTS = {"));
    const keys = [...block.matchAll(/^\s+"?([a-z-]+)"?:/gm)].map((match) => match[1]);
    expect(keys.sort()).toEqual(manifest.parts.map((part) => part.name).sort());
    expect(keys).toHaveLength(49);
  });
});

const shot = (cueLine: number, cueWord: string, over: Partial<Shot> = {}): Shot => ({
  cueLine,
  cueWord,
  set: "ridge-rider",
  camera: "push-in",
  mood: "sunset",
  actors: ["birds"],
  options: {},
  letterbox: false,
  ...over,
});

const input: CompositionInput = {
  script: {
    title: "The <script>Dragon</script>",
    hook: "The boy they stole came back.",
    lines: [{ display: "x", spoken: "x" }, { display: "y", spoken: "y" }],
    claims: [],
    caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] },
    mood: "sunset",
    fiction: false,
  },
  voice: {
    wavPath: "voice.wav",
    words: [
      { w: "The", s: 0.25, e: 0.5, line: 1 },
      { w: "Krujë,", s: 2, e: 2.6, line: 2 },
      { w: "1443.", s: 2.6, e: 3.4, line: 2 },
      { w: "WAIT.", s: 4.5, e: 5, line: 3 },
      { w: "End.", s: 6, e: 6.5, line: 4 },
    ],
    segments: [{ start: 0.25, end: 0.5, text: "The" }],
    durationSeconds: 8,
  },
  shots: {
    shots: [
      shot(1, "The"),
      shot(2, "Krujë", { set: "castle", camera: "orbit-aerial", actors: ["crowd"], options: { flag: "red-eagle" } }),
      shot(3, "WAIT", { set: "title-void", camera: "push", actors: ["embers"], overlay: { kind: "wait", text: "WAIT." } }),
      shot(4, "End", { camera: "crane-out" }),
    ],
  },
  hits: { boom: [] },
  seconds: 8.8,
};

describe("compositionData", () => {
  it("places every shot from 0 to the video's end, in order", () => {
    const { SHOTS } = compositionData(input);
    expect(SHOTS[0]!.t).toBe(0);
    for (let i = 1; i < SHOTS.length; i++) expect(SHOTS[i]!.t).toBeGreaterThan(SHOTS[i - 1]!.t);
    expect(SHOTS.at(-1)!.end).toBe(8.8);
  });

  it("refuses a shot that names a camera the set doesn't have", () => {
    const bad = { ...input, shots: { shots: [...input.shots.shots.slice(0, 3), shot(4, "End", { camera: "orbit-aerial" })] } };
    expect(() => compositionData(bad)).toThrow(/no camera "orbit-aerial"/);
  });
});

describe("dataScript and the page", () => {
  it("keeps diacritics and escapes anything that could close a tag", () => {
    const script = dataScript(compositionData(input));
    expect(script).toContain("Krujë,");
    expect(script).not.toContain("<script>");
    expect(script).toContain("\\u003cscript>");
  });

  it("declares the video's length on the root and the canvas", () => {
    const html = compositionHtml(8.8);
    expect(html.match(/data-duration="8\.800"/g)).toHaveLength(2);
    expect(html).toContain('src="engine/main.js"');
  });
});

const plan: ScenePlan = scenePlanSchemaFor(loadKitManifest()).parse({
  places: [{
    id: "place-1", about: "a square", ground: { kind: "asphalt" }, sky: "night",
    items: [
      { kind: "part", name: "tower", id: "tower", x: 0, z: 0 },
      { kind: "part", name: "sign", x: 10, z: 5, text: '</script><b>"x"' },
    ],
  }],
});

describe("built places", () => {
  const withPlace: CompositionInput = {
    ...input,
    places: plan,
    shots: { shots: [...input.shots.shots.slice(0, 3), shot(4, "End", { set: "place-1", camera: "orbit", mood: "night", actors: [], options: { target: "tower" } })] },
  };

  it("builds a shot on a built place and hands the plan to the kit", () => {
    expect(compositionData(withPlace).PLACES).toEqual(plan);
  });

  it("escapes place text in data.js", () => {
    const script = dataScript(compositionData(withPlace));
    expect(script).not.toContain("</script>");
    expect(script).toContain("\\u003c/script>");
  });

  it("refuses a shot on a place the video doesn't have", () => {
    expect(() => compositionData({ ...withPlace, places: undefined })).toThrow(/place-1/);
  });

  it("has fixtures that parse and together use every part and every move", () => {
    const manifest = loadKitManifest();
    const dir = path.join(kitDir(), "fixtures");
    const fixtures = readdirSync(dir).filter((name) => name.endsWith(".json"));
    expect(fixtures).toHaveLength(6);
    const parts = new Set<string>();
    const moves = new Set<string>();
    for (const name of fixtures) {
      const fixture = JSON.parse(readFileSync(path.join(dir, name), "utf8")) as { plan: unknown; shots: { camera: string }[] };
      const parsed = scenePlanSchemaFor(manifest).parse(fixture.plan);
      for (const item of parsed.places.flatMap((place) => place.items)) if (item.kind === "part") parts.add(item.name);
      for (const shot of fixture.shots) moves.add(shot.camera);
    }
    expect([...parts].sort()).toEqual(manifest.parts.map((part) => part.name).sort());
    expect([...moves].sort()).toEqual(manifest.moves.map((move) => move.name).sort());
  });
});
