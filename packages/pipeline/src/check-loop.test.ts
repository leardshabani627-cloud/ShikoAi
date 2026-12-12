import { KitManifestSchema, MOODS, type Director, type Shot, type StillReview } from "@shikoai/core";
import { describe, expect, it, vi } from "vitest";
import { runCheckLoop } from "./check-loop";

const part = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: {
    "title-void": { about: "black with embers", cameras: [part("push")], safeCamera: "push", moods: [...MOODS], actors: [], options: {} },
    castle: { about: "c", cameras: [part("orbit-aerial"), part("gate-push"), part("wide")], safeCamera: "orbit-aerial", moods: [...MOODS], actors: [], options: {} },
  },
  overlays: [part("wait")],
  fallback: { set: "castle", camera: "orbit-aerial" },
});
const lines = ["One.", "Two.", "Three.", "Four."];
const words = lines.map((t, i) => ({ w: t, s: i * 3 + 0.2, e: i * 3 + 0.6, line: i + 1 }));
const script = { title: "t", hook: "One.", mood: "battle" as const, fiction: false, claims: [], lines: lines.map((t) => ({ display: t, spoken: t })), caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] } };
const shot = (cueLine: number): Shot => ({ cueLine, cueWord: words[cueLine - 1]!.w, set: "castle", camera: "gate-push", mood: "battle", actors: [], options: {}, letterbox: false });
const shots = { shots: [shot(1), shot(2), shot(3), shot(4)] };

function loop(reviews: StillReview[], bad: number[] = [], list = shots) {
  const review = vi.fn<Director["review"]>(async () => reviews.shift() ?? { shots: [] });
  const stills = vi.fn(async (_dir: string, times: readonly number[]) => ({ sheetPaths: ["s.jpg"], framePaths: times.map(String), bad: times.length === list.shots.length ? bad : [] }));
  const input = { shots: list, words, seconds: 12, manifest, script, build: async () => "scene", renderer: { stills }, director: { review, redesign: vi.fn() }, dir: "out" };
  return { run: () => runCheckLoop(input), review, stills };
}

describe("runCheckLoop", () => {
  it("checks again only the shots the first round changed", async () => {
    const { run, review, stills } = loop([{ shots: [{ index: 2, verdict: "camera", camera: "orbit-aerial", reason: "wall" }] }]);
    await run();
    expect(stills).toHaveBeenCalledTimes(2);
    expect(stills.mock.calls[0]![1]).toHaveLength(4);
    expect(stills.mock.calls[1]![1]).toHaveLength(1);
    expect(review.mock.calls[1]![1].shots).toEqual([{ ...shot(3), camera: "orbit-aerial" }]);
  });

  it("applies a second-round verdict to the right shot of the whole video", async () => {
    const { run } = loop([
      { shots: [{ index: 2, verdict: "camera", camera: "orbit-aerial", reason: "wall" }] },
      { shots: [{ index: 0, verdict: "camera", camera: "wide", reason: "too close" }] },
    ]);
    const checked = await run();
    expect(checked.shots.shots.map((s) => s.camera)).toEqual(["gate-push", "gate-push", "wide", "gate-push"]);
  });

  it("keeps a title card the brightness check calls blank: it is black by design", async () => {
    const card: Shot = { ...shot(3), set: "title-void", camera: "push", overlay: { kind: "big-number", text: "3 - 4" } };
    const list = { shots: [shot(1), shot(2), card, shot(4)] };
    const { run } = loop([], [2], list);
    const checked = await run();
    expect(checked.shots.shots[2]).toEqual(card);
    expect(checked.fixes).toEqual([]);
  });
});
