import { KitManifestSchema, MOODS, type Research, type Script, type ShotList } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { createDirector } from "./director";
import type { ModelClient, ModelRequest } from "./gemini-model";

const part = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: { "title-void": { about: "void", cameras: [part("push")], safeCamera: "push", moods: [...MOODS], actors: [], options: {} } },
  overlays: [part("wait")],
  fallback: { set: "title-void", camera: "push" },
  parts: [part("building"), part("flag-kosovo"), part("crowd")],
  moves: [part("establishing"), part("orbit")],
});

function fakeModel(...answers: unknown[]): ModelClient & { requests: ModelRequest[] } {
  const requests: ModelRequest[] = [];
  return {
    requests,
    async complete(request) {
      requests.push(request);
      return JSON.stringify(answers.shift());
    },
  };
}

const script: Script = {
  title: "Prishtina, 2008", hook: "A city wakes up free.", mood: "dawn", fiction: false, claims: [],
  lines: [{ display: "A city wakes up free.", spoken: "A city wakes up free." }],
  caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] },
};
const research: Research = { kind: "factual", facts: [{ text: "Kosovo declared independence on 17 February 2008.", sourceUrl: "https://example.org" }], sources: [] };

const item = (name: string, more: Record<string, unknown> = {}) => ({ kind: "part", name, x: 0, z: 0, ...more });
const place = (id: string, items: unknown[]) => ({ id, about: "Prishtina square", ground: { kind: "asphalt", hills: 0 }, sky: "dawn", items });

describe("design and redesign", () => {
  it("design returns a checked plan, repairing an unknown part once", async () => {
    const model = fakeModel(
      { places: [place("place-1", [item("spaceship")])] },
      { places: [place("place-1", [item("flag-kosovo", { id: "flag", size: [1, 2, 3] }), item("crowd", { repeat: { pattern: "scatter", count: 6, spread: 30 } })])] },
    );
    const plan = await createDirector(model).design(script, research, manifest);
    expect(plan.places[0]?.items.map((i) => i.name)).toEqual(["flag-kosovo", "crowd"]);
    expect(plan.places[0]?.items[0]?.size).toEqual([1, 2, 3]);
    expect(model.requests).toHaveLength(2);
    expect(model.requests[1]?.user).toContain('unknown part "spaceship"');
    expect(model.requests[0]?.user).toContain("flag-kosovo");
  });

  it("brings numbers that are just out of range into range, without a repair request", async () => {
    const steam = item("crowd", { id: "Steam_Cloud", x: 160, scale: 30, repeat: { pattern: "row", count: 1000, spread: 0.5 }, motion: { type: "rise", speed: 8 } });
    const table = { kind: "shape", name: "box", x: 0, z: 0, size: [1.2, 0.02, 0.8] };
    const model = fakeModel({ places: [{ ...place("place-1", [table, steam]), ground: { kind: "floor", hills: 3 } }] });
    const plan = await createDirector(model).design(script, research, manifest);
    const [top, cloud] = plan.places[0]?.items ?? [];
    expect(top?.size).toEqual([1.2, 0.1, 0.8]);
    expect(cloud).toMatchObject({ id: "steam-cloud", x: 150, scale: 20, repeat: { count: 400, spread: 1 }, motion: { speed: 5 } });
    expect(plan.places[0]?.ground.hills).toBe(1);
    expect(model.requests).toHaveLength(1);
  });

  it("keeps the good items when the repaired design still has a part the kit lacks", async () => {
    const answer = { places: [place("place-1", [item("espresso-machine"), item("building", { id: "cafe" }), item("crowd")])] };
    const model = fakeModel(answer, answer);
    const plan = await createDirector(model).design(script, research, manifest);
    expect(plan.places[0]?.items.map((i) => i.name)).toEqual(["building", "crowd"]);
    expect(model.requests).toHaveLength(2);
  });

  it("still gives up when nothing in the repaired design can be built", async () => {
    const answer = { places: [place("place-1", [item("espresso-machine"), item("coffee-cup")])] };
    await expect(createDirector(fakeModel(answer, answer)).design(script, research, manifest)).rejects.toThrow(/unknown part/);
  });

  it("redesign keeps the place id", async () => {
    const model = fakeModel({ place: place("place-3", [item("building", { id: "hall" })]) });
    const before = { ...place("place-1", [item("crowd")]), ground: { kind: "asphalt" as const, hills: 0 }, sky: "dawn" as const };
    const parsed = await createDirector(model).redesign(before as never, "no flag in sight", script, manifest);
    expect(parsed.id).toBe("place-1");
    expect(parsed.items[0]?.id).toBe("hall");
    expect(model.requests[0]?.user).toContain("no flag in sight");
  });

  it("review passes rebuild through", async () => {
    const shots: ShotList = { shots: [{ cueLine: 1, cueWord: "A", set: "title-void", camera: "push", mood: "dawn", actors: [], options: {}, letterbox: false }] };
    const model = fakeModel({ shots: [{ shot: 1, verdict: "rebuild", set: "", camera: "", reason: "the flag is missing" }] });
    const review = await createDirector(model).review(["sheet.jpg"], shots, manifest, [1]);
    expect(review.shots[0]).toEqual({ index: 0, verdict: "rebuild", reason: "the flag is missing" });
  });
});
