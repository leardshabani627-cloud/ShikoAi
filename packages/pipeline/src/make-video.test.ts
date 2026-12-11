import {
  InvalidReplyError,
  KitManifestSchema,
  MOODS,
  QUOTA_MESSAGE,
  QuotaError,
  RefusedError,
  type Director,
  type Script,
  type Shot,
  type VideoJob,
  type VideoJobEvent,
  type VoiceTrack,
} from "@shikoai/core";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { captionText } from "./caption-text";
import { createVideoMaker, type VideoMakerPorts } from "./make-video";

const part = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: {
    "ridge-rider": { about: "r", cameras: [part("push-in"), part("crane-out")], safeCamera: "push-in", moods: [...MOODS], actors: [part("birds")], options: {} },
    castle: { about: "c", cameras: [part("orbit-aerial"), part("gate-push")], safeCamera: "orbit-aerial", moods: [...MOODS], actors: [part("crowd")], options: {} },
  },
  overlays: [part("wait")],
  fallback: { set: "ridge-rider", camera: "push-in" },
});

const script: Script = {
  title: "Torvioll", hook: "Three thousand riders hid.", mood: "battle", fiction: false,
  lines: ["Three thousand riders hid.", "The army marched in.", "Then the trap closed.", "Krujë still stands."].map((t) => ({ display: t, spoken: t })),
  claims: [], caption: { description: "The ambush at Torvioll in 1444.", hashtags: ["#history", "#albania", "#skanderbeg"], sources: [{ title: "Wikipedia", url: "https://en.wikipedia.org/wiki/Battle_of_Torvioll" }] },
};
const words = script.lines.map((line, i) => ({ w: line.display.split(" ")[0]!, s: i * 3 + 0.25, e: i * 3 + 0.6, line: i + 1 }));
const voice: VoiceTrack = { wavPath: "voice.wav", words, segments: words.map((w) => ({ start: w.s, end: w.e + 2, text: "x" })), durationSeconds: 13.2 };
const shot = (cueLine: number, set = "castle", camera = "gate-push"): Shot => ({ cueLine, cueWord: words[cueLine - 1]!.w, set, camera, mood: "battle", actors: [], options: {}, letterbox: false });
const shots = { shots: [shot(1, "ridge-rider", "crane-out"), shot(2), shot(3), shot(4, "ridge-rider", "crane-out")] };

function ports(over: { director?: Partial<Director>; bad?: number[] } = {}) {
  const jobs = new Map<string, VideoJob>();
  const director: Director = {
    classify: vi.fn(async () => "factual" as const),
    write: vi.fn(async () => script),
    shorten: vi.fn(async () => script),
    // These videos use the ready sets: the design can't be used.
    design: vi.fn(async () => { throw new InvalidReplyError("no places"); }),
    redesign: vi.fn(async () => { throw new InvalidReplyError("no places"); }),
    direct: vi.fn(async () => shots),
    review: vi.fn(async () => ({ shots: [] })),
    ...over.director,
  };
  const built: (typeof shots)[] = [];
  const p = {
    director,
    researcher: { research: vi.fn(async () => ({ kind: "factual" as const, facts: [], sources: [] })) },
    voice: { speak: vi.fn(async () => voice) },
    score: { compose: vi.fn(async () => ({ musicPath: "m.wav", sfxPath: "s.wav", hits: {} })) },
    scenes: { manifest: () => manifest, build: vi.fn(async (input: { shots: typeof shots }) => (built.push(input.shots), "scene")) },
    renderer: {
      stills: vi.fn(async (_dir: string, times: readonly number[]) => ({ sheetPaths: ["sheet.jpg"], framePaths: times.map(String), bad: over.bad ?? [] })),
      render: vi.fn(async ({ outPath }: { outPath: string }) => ({ path: outPath, width: 1080, height: 1920, durationSeconds: 13.8, fps: 30, sizeBytes: 1000 })),
    },
    jobs: { save: async (job: VideoJob) => (jobs.set(job.id, structuredClone(job)), `${job.id}.json`), load: async (id: string) => jobs.get(id) },
    outputDir: mkdtempSync(path.join(tmpdir(), "shikoai-make-")),
  } satisfies VideoMakerPorts;
  return { ...p, built };
}

const request = { prompt: "The Battle of Torvioll", seconds: 30 };

describe("makeVideo", () => {
  it("reports the steps in order and saves the video, caption and record", async () => {
    const p = ports();
    const events: VideoJobEvent[] = [];
    const made = await createVideoMaker(p).makeVideo(request, { onEvent: (e) => events.push(e) });
    expect(events.map((e) => e.type)).toEqual(["researching", "writing", "voicing", "designing", "designing", "directing", "building", "checking", "rendering", "done"]);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    expect(made.job.video?.durationSeconds).toBe(13.8);
    expect(p.renderer.render.mock.calls[0]![0]).toMatchObject({ seconds: 13.8 });
    expect(readFileSync(made.captionPath, "utf8")).toContain("Sources:\n- Wikipedia: https://en.wikipedia.org/wiki/Battle_of_Torvioll");
  });

  it("hands over the job record with each event, so the title is known before the render ends", async () => {
    const titles: Record<string, string | undefined> = {};
    await createVideoMaker(ports()).makeVideo(request, { onEvent: (e, job) => (titles[e.type] = job.script?.title) });
    expect(titles.writing).toBeUndefined();
    expect(titles.voicing).toBe(script.title);
    expect(titles.rendering).toBe(script.title);
  });

  it("ends a refused prompt as REFUSED without making a voice", async () => {
    const p = ports({ director: { classify: async () => { throw new RefusedError("gore"); } } });
    const made = await createVideoMaker(p).makeVideo(request);
    expect(made.ok ? undefined : made.error).toEqual({ step: "researching", code: "REFUSED", message: "gore" });
    expect(p.voice.speak).not.toHaveBeenCalled();
  });

  it("ends with the exact quota message when every model is out of quota", async () => {
    const made = await createVideoMaker(ports({ director: { write: async () => { throw new QuotaError(); } } })).makeVideo(request);
    expect(made.ok ? undefined : made.error).toEqual({ step: "writing", code: "QUOTA", message: QUOTA_MESSAGE });
  });

  it("uses the safe shot list when the director's shots can't be used", async () => {
    const made = await createVideoMaker(ports({ director: { direct: async () => { throw new InvalidReplyError("x"); } } })).makeVideo(request);
    expect(made.ok).toBe(true);
    expect(made.job.shots?.shots[0]).toMatchObject({ set: "ridge-rider", camera: "push-in", cueLine: 1 });
  });

  it("gives a shot that stays blank its set's safe camera, then the kit's fallback", async () => {
    const made = await createVideoMaker(ports({ bad: [1] })).makeVideo(request);
    expect(made.job.shots?.shots[1]).toMatchObject({ set: "ridge-rider", camera: "push-in" });
    expect(made.job.fixes).toEqual(["shot 2: blank still, safe camera", "shot 2: blank still, safe camera"]);
  });

  it("applies a camera the reviewer asks for once, and keeps the rest", async () => {
    const review = vi.fn(async () => ({ shots: [{ index: 2, verdict: "camera" as const, camera: "orbit-aerial", reason: "wall fills frame" }] }));
    const made = await createVideoMaker(ports({ director: { review } })).makeVideo(request);
    expect(made.job.shots?.shots[2]).toMatchObject({ set: "castle", camera: "orbit-aerial" });
    expect(made.job.shots?.shots[1]).toMatchObject({ camera: "gate-push" });
  });
});

describe("captionText", () => {
  it("keeps links out of the description and notes fiction instead of sources", () => {
    const text = captionText(script);
    expect(text.split("\n\n")[0]).not.toMatch(/https?:/);
    expect(captionText({ ...script, fiction: true })).toContain("Alternate history / fiction.");
    expect(captionText({ ...script, fiction: true })).not.toContain("Sources:");
  });
});
