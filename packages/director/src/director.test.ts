import { ApiError, type GoogleGenAI } from "@google/genai";
import { InvalidReplyError, KitManifestSchema, MOODS, QuotaError, RefusedError, type Research, type Script, type VoiceTrack } from "@shikoai/core";
import { describe, expect, it, vi } from "vitest";
import { checkClaims } from "./claim-check";
import { createDirector } from "./director";
import { createGeminiModel, type ModelClient, type ModelRequest } from "./gemini-model";

const part = (name: string) => ({ name, about: name });
const manifest = KitManifestSchema.parse({
  sets: {
    "ridge-rider": { about: "rider", cameras: [part("push-in"), part("crane-out")], safeCamera: "push-in", moods: [...MOODS], actors: [part("birds")], options: { flag: ["red-eagle", "red", "none"] } },
    "title-void": { about: "void", cameras: [part("push")], safeCamera: "push", moods: [...MOODS], actors: [part("embers")], options: {} },
  },
  overlays: [part("wait"), part("number")],
  fallback: { set: "ridge-rider", camera: "push-in" },
});

/** A ModelClient that answers from a list and records every request. */
function fakeModel(...answers: unknown[]): ModelClient & { requests: ModelRequest[] } {
  const requests: ModelRequest[] = [];
  return {
    requests,
    async complete(request) {
      requests.push(request);
      const next = answers.shift();
      return typeof next === "string" ? next : JSON.stringify(next);
    },
  };
}

const shot = (cueLine: number, cueWord: string, set = "ridge-rider", camera = "push-in") => ({
  cueLine, cueWord, set, camera, mood: "sunset", actors: [], flag: "red", letterbox: false,
});
const goodShots = { shots: [shot(1, "The"), shot(2, "Wait", "title-void", "push"), shot(3, "He", "ridge-rider", "crane-out"), shot(4, "Still")] };

const script: Script = {
  title: "T", hook: "The boy came back.", mood: "sunset", fiction: false, claims: [],
  lines: [{ display: "The boy came back.", spoken: "The boy came back." }, { display: "Wait.", spoken: "Wait." }],
  caption: { description: "d", hashtags: ["#a", "#b", "#c"], sources: [] },
};
const voice: VoiceTrack = { wavPath: "v.wav", words: [], segments: [{ start: 0.25, end: 2, text: "x" }], durationSeconds: 12 };

describe("director replies", () => {
  it("asks exactly once to repair a shot list with an unknown set, quoting the problem", async () => {
    const bad = { shots: [shot(1, "The", "castle", "gate-push"), ...goodShots.shots.slice(1)] };
    const model = fakeModel(bad, goodShots);
    const list = await createDirector(model).direct(script, voice, manifest);
    expect(model.requests).toHaveLength(2);
    expect(model.requests[1]!.user).toContain('unknown set "castle"');
    expect(list.shots[0]!.options).toEqual({ flag: "red" });
    expect(list.shots[1]!.options).toEqual({});
  });

  it("throws InvalidReplyError after a second bad answer", async () => {
    const model = fakeModel("not json", { shots: [] });
    await expect(createDirector(model).direct(script, voice, manifest)).rejects.toBeInstanceOf(InvalidReplyError);
  });

  it("turns a refusal into RefusedError with the model's reason", async () => {
    const model = fakeModel({ refused: "gore", kind: "factual" });
    await expect(createDirector(model).classify("x")).rejects.toEqual(new RefusedError("gore"));
  });
});

describe("checkClaims", () => {
  const facts = (text: string): Research => ({ kind: "factual", facts: [{ text, sourceUrl: "https://en.wikipedia.org/wiki/X" }], sources: [{ title: "X", url: "https://en.wikipedia.org/wiki/X" }] });
  const withClaim = { ...script, claims: [{ text: "In 1450 the Sultan came with cannons", status: "sourced" as const }] };

  it("makes an unbacked number a legend and keeps a backed one", () => {
    expect(checkClaims(withClaim, facts("In 1466 Mehmed marched.")).claims[0]!.status).toBe("legend");
    expect(checkClaims(withClaim, facts("The Sultan besieged Krujë in 1450.")).claims[0]!.status).toBe("sourced");
  });

  it("skips fiction and lists only the research's sources", () => {
    const fiction = checkClaims(withClaim, { kind: "fiction", facts: [], sources: [] });
    expect(fiction.claims[0]!.status).toBe("sourced");
    expect(checkClaims(withClaim, facts("x")).caption.sources).toHaveLength(1);
  });
});

describe("Gemini fallback", () => {
  const request = { system: "s", user: "u", schema: {} };
  const client = (error: Error) => ({ models: { generateContent: vi.fn().mockRejectedValue(error) } }) as unknown as GoogleGenAI & { models: { generateContent: ReturnType<typeof vi.fn> } };

  it("throws QuotaError when every model is out of quota", async () => {
    const gemini = client(new ApiError({ message: "quota", status: 429 }));
    await expect(createGeminiModel(gemini, { models: ["a", "b", "c"], pause: async () => {} }).complete(request)).rejects.toBeInstanceOf(QuotaError);
    expect(gemini.models.generateContent).toHaveBeenCalledTimes(3);
  });

  it("tries the list twice when every model is busy", async () => {
    const gemini = client(new ApiError({ message: "busy", status: 503 }));
    await expect(createGeminiModel(gemini, { models: ["a", "b"], pause: async () => {} }).complete(request)).rejects.toBeInstanceOf(ApiError);
    expect(gemini.models.generateContent).toHaveBeenCalledTimes(4);
  });

  it("lets a model that timed out rest, then asks it again", async () => {
    const generateContent = vi.fn(async ({ model }: { model: string }) => {
      if (model === "slow") throw new ApiError({ message: "timed out", status: 504 });
      return { text: "{}" };
    });
    const gemini = { models: { generateContent } } as unknown as GoogleGenAI;
    let nowMs = 0;
    const model = createGeminiModel(gemini, { models: ["slow", "fast"], pause: async () => {}, now: () => nowMs });
    const asked = () => generateContent.mock.calls.map(([call]) => call.model).join(" ");

    await model.complete(request);
    expect(asked()).toBe("slow fast");
    await model.complete(request);
    expect(asked()).toBe("slow fast fast");
    nowMs = 6 * 60_000;
    await model.complete(request);
    expect(asked()).toBe("slow fast fast slow fast");
  });
});
