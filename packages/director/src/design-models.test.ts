import { KitManifestSchema, MOODS, type Research, type Script } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { createDirector } from "./director";
import type { ModelClient, ModelRequest } from "./gemini-model";

const named = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: { "title-void": { about: "void", cameras: [named("push")], safeCamera: "push", moods: [...MOODS], actors: [], options: {} } },
  overlays: [named("wait")],
  fallback: { set: "title-void", camera: "push" },
  parts: [named("building")],
  moves: [named("establishing")],
  models: [
    { name: "coffee-cup", about: "cup of coffee, 0.1 m tall", files: ["food/cup-coffee.glb"], scale: 0.4 },
    { name: "woman", about: "woman, 1.7 m tall", files: ["people/character-female-a.glb"], scale: 2.2, animated: true },
  ],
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
  title: "Morning coffee", hook: "She orders the same thing.", mood: "day", fiction: true, claims: [],
  lines: [{ display: "She orders the same thing.", spoken: "She orders the same thing." }],
  caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] },
};
const research: Research = { kind: "fiction", facts: [], sources: [] };
const place = (items: unknown[]) => ({ places: [{ id: "place-1", about: "a café", ground: { kind: "floor" }, sky: "day", items }] });

describe("designing with real models", () => {
  it("shows Gemini the model catalogue and the actions people can do", async () => {
    const model = fakeModel(place([{ kind: "model", name: "coffee-cup", x: 0, z: 0, y: 0.75 }]));
    await createDirector(model).design(script, research, manifest);
    const prompt = model.requests[0]?.user ?? "";
    expect(prompt).toContain("- coffee-cup: cup of coffee, 0.1 m tall");
    expect(prompt).toContain("- woman (animated): woman, 1.7 m tall");
    expect(model.requests[0]?.system).toContain("idle, walk, run");
  });

  it("keeps a person's action and drops colours on models (they keep their own)", async () => {
    const model = fakeModel(place([{ kind: "model", name: "woman", id: "Guest", x: 1, z: 2, action: "sit", color: "#ff0000" }]));
    const plan = await createDirector(model).design(script, research, manifest);
    const [woman] = plan.places[0]?.items ?? [];
    expect(woman).toMatchObject({ kind: "model", name: "woman", id: "guest", action: "sit" });
    expect(woman?.color).toBeUndefined();
  });

  it("asks again for an unknown model, then leaves it out", async () => {
    const answer = place([{ kind: "model", name: "dragon", x: 0, z: 0 }, { kind: "model", name: "coffee-cup", x: 0, z: 0 }]);
    const model = fakeModel(answer, answer);
    const plan = await createDirector(model).design(script, research, manifest);
    expect(model.requests[1]?.user).toContain('unknown model "dragon"');
    expect(plan.places[0]?.items.map((i) => i.name)).toEqual(["coffee-cup"]);
  });
});
