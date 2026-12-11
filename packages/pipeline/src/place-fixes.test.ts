import { InvalidReplyError, KitManifestSchema, MOODS, QuotaError, scenePlanSchemaFor, type Director, type ScenePlan, type Shot, type VideoJobEvent } from "@shikoai/core";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createVideoMaker, type VideoMakerPorts } from "./make-video";
import { fallbackShots, safeShot } from "./shot-fixes";
import { manifestWithPlaces } from "@shikoai/core";

const part = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: {
    "ridge-rider": { about: "r", cameras: [part("push-in")], safeCamera: "push-in", moods: [...MOODS], actors: [], options: {} },
    "title-void": { about: "v", cameras: [part("push")], safeCamera: "push", moods: [...MOODS], actors: [], options: {} },
  },
  overlays: [part("wait")],
  fallback: { set: "ridge-rider", camera: "push-in" },
  parts: [part("flag-kosovo"), part("crowd")],
  moves: [part("establishing"), part("orbit"), part("close-up")],
});
const plan: ScenePlan = scenePlanSchemaFor(manifest).parse({
  places: [{ id: "place-1", about: "Prishtina", ground: { kind: "asphalt" }, sky: "night", items: [{ kind: "part", name: "flag-kosovo", id: "flag", x: 0, z: 0 }] }],
});
const withPlaces = manifestWithPlaces(manifest, plan);

const lines = ["A city wakes.", "Flags rise.", "People sing.", "Free."];
const script = { title: "Prishtina", hook: "A city wakes.", mood: "night" as const, fiction: false, claims: [], lines: lines.map((t) => ({ display: t, spoken: t })), caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] } };
const words = lines.map((t, i) => ({ w: t.split(" ")[0]!, s: i * 3 + 0.2, e: i * 3 + 0.6, line: i + 1 }));
const voice = { wavPath: "v.wav", words, segments: words.map((w) => ({ start: w.s, end: w.e, text: w.w })), durationSeconds: 12 };
const onPlace = (cueLine: number, camera = "orbit"): Shot => ({ cueLine, cueWord: words[cueLine - 1]!.w, set: "place-1", camera, mood: "night", actors: [], options: { target: "flag" }, letterbox: false });
const shots = { shots: [onPlace(1), onPlace(2, "close-up"), onPlace(3), onPlace(4)] };

function ports(director: Partial<Director> = {}) {
  const p = {
    director: {
      classify: vi.fn(async () => "factual" as const), write: vi.fn(async () => script), shorten: vi.fn(async () => script),
      design: vi.fn(async () => plan), redesign: vi.fn(async () => plan.places[0]!), direct: vi.fn(async () => shots),
      review: vi.fn(async () => ({ shots: [] })), ...director,
    },
    researcher: { research: vi.fn(async () => ({ kind: "factual" as const, facts: [], sources: [] })) },
    voice: { speak: vi.fn(async () => voice) },
    score: { compose: vi.fn(async () => ({ musicPath: "m.wav", sfxPath: "s.wav", hits: {} })) },
    scenes: { manifest: () => manifest, build: vi.fn<(input: unknown) => Promise<string>>(async () => "scene") },
    renderer: {
      stills: vi.fn(async (_d: string, times: readonly number[]) => ({ sheetPaths: ["s.jpg"], framePaths: times.map(String), bad: [] })),
      render: vi.fn(async ({ outPath }: { outPath: string }) => ({ path: outPath, width: 1080, height: 1920, durationSeconds: 12.6, fps: 30, sizeBytes: 1 })),
    },
    jobs: { save: async () => "job.json", load: async () => undefined },
    outputDir: mkdtempSync(path.join(tmpdir(), "shikoai-places-")),
  } satisfies VideoMakerPorts;
  return p;
}
const request = { prompt: "Kosovo, 17 February 2008", seconds: 20 };

describe("built places in makeVideo", () => {
  it("designs the places between voicing and directing, and builds with them", async () => {
    const p = ports();
    const events: VideoJobEvent[] = [];
    const made = await createVideoMaker(p).makeVideo(request, { onEvent: (e) => events.push(e) });
    expect(events.map((e) => e.type)).toEqual(["researching", "writing", "voicing", "designing", "directing", "building", "checking", "rendering", "done"]);
    expect(made.job.places).toEqual(plan);
    expect(vi.mocked(p.director.direct).mock.calls[0]![2].sets["place-1"]).toBeDefined();
    expect(p.scenes.build.mock.calls.at(-1)![0]).toMatchObject({ places: plan });
  });

  it("makes the video from the ready sets when the design can't be used", async () => {
    const p = ports({ design: async () => { throw new InvalidReplyError("x"); }, direct: async () => ({ shots: [{ ...onPlace(1), set: "ridge-rider", camera: "push-in", options: {} }, { ...onPlace(2), set: "title-void", camera: "push", options: {} }, { ...onPlace(3), set: "ridge-rider", camera: "push-in", options: {} }, { ...onPlace(4), set: "title-void", camera: "push", options: {} }] }) });
    const made = await createVideoMaker(p).makeVideo(request);
    expect(made.ok).toBe(true);
    expect(made.job.places).toBeUndefined();
  });

  it("ends with QUOTA when the design is out of quota", async () => {
    const made = await createVideoMaker(ports({ design: async () => { throw new QuotaError(); } })).makeVideo(request);
    expect(made.ok ? undefined : made.error).toMatchObject({ step: "designing", code: "QUOTA" });
  });

  it("redesigns a place the reviewer rejects, once, then moves the shot to title-void", async () => {
    const review = vi.fn(async () => ({ shots: [{ index: 0, verdict: "rebuild" as const, reason: "no flag" }] }));
    const p = ports({ review });
    const made = await createVideoMaker(p).makeVideo(request);
    expect(p.director.redesign).toHaveBeenCalledTimes(1);
    expect(vi.mocked(p.director.redesign).mock.calls[0]![1]).toBe("no flag");
    expect(made.job.shots?.shots[0]).toMatchObject({ set: "title-void", camera: "push" });
    expect(made.job.shots?.shots[1]).toMatchObject({ set: "place-1", camera: "close-up" });
  });
});

describe("place-aware shot fixes", () => {
  it("sends a built place's blank shot to the establishing move, then to title-void", () => {
    const first = safeShot(onPlace(1), withPlaces);
    expect(first).toMatchObject({ set: "place-1", camera: "establishing", mood: "night" });
    expect(safeShot(first, withPlaces)).toMatchObject({ set: "title-void", camera: "push", mood: "night" });
  });

  it("builds the safe shot list from the places when there are some", () => {
    const list = fallbackShots(script, withPlaces);
    expect(list.shots[0]).toMatchObject({ set: "place-1", camera: "establishing", mood: "night", options: { target: "center" } });
    expect(list.shots.every((s) => s.set === "place-1")).toBe(true);
  });
});
