import { ApiError, FinishReason, type GenerateContentParameters, type GoogleGenAI } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import { createGeminiCopyModel, DEFAULT_COPY_MODELS } from "./gemini-copy-model";

/** A stand-in for the SDK client: records the request and answers with `response`. */
function clientAnswering(response: object) {
  const generateContent = vi.fn<(request: GenerateContentParameters) => Promise<object>>(async () => response);
  return { client: { models: { generateContent } } as unknown as GoogleGenAI, generateContent };
}

const request = { system: "You write promo copy.", user: "Write the promo text in Albanian (sq)." };

describe("Gemini copy model", () => {
  it("asks for JSON that matches the reply schema, with the system prompt apart from the product data", async () => {
    const { client, generateContent } = clientAnswering({ text: '{"slogan":"x"}', candidates: [{ finishReason: FinishReason.STOP }] });

    await createGeminiCopyModel(client).complete(request);

    const sent = generateContent.mock.calls[0]?.[0];
    expect(sent).toMatchObject({
      model: DEFAULT_COPY_MODELS[0],
      contents: request.user,
      config: { systemInstruction: request.system, responseMimeType: "application/json" },
    });
    expect(sent?.config?.responseJsonSchema).toMatchObject({
      type: "object",
      required: ["slogan", "shortDescription", "styleId", "brandColor"],
      properties: { styleId: { enum: ["clean", "bold", "luxury"] } },
    });
    expect(sent?.config?.responseJsonSchema).not.toHaveProperty("$schema");
  });

  it.each([
    [{ text: ' {"a":1} ', candidates: [{ finishReason: FinishReason.STOP }] }, { text: '{"a":1}', ending: "complete" }],
    [{ text: '{"slog', candidates: [{ finishReason: FinishReason.MAX_TOKENS }] }, { ending: "cut-off", reason: "MAX_TOKENS" }],
    [{ text: undefined, candidates: [{ finishReason: FinishReason.SAFETY }] }, { text: null, ending: "refused", reason: "SAFETY" }],
    [{ text: undefined, promptFeedback: { blockReason: "PROHIBITED_CONTENT" } }, { text: null, ending: "refused", reason: "PROHIBITED_CONTENT" }],
  ])("reads how the answer ended: %o", async (response, reply) => {
    const { client } = clientAnswering(response);

    expect(await createGeminiCopyModel(client).complete(request)).toMatchObject(reply);
  });
});

describe("Gemini copy model, when a model is busy", () => {
  const ok = { text: '{"slogan":"x"}', candidates: [{ finishReason: FinishReason.STOP }] };
  const busy = new ApiError({ message: "This model is currently experiencing high demand.", status: 503 });

  /** A client that throws the given errors in order, then answers `ok`. */
  function clientFailing(...errors: Error[]) {
    const generateContent = vi.fn<(request: GenerateContentParameters) => Promise<object>>(async () => {
      const error = errors.shift();
      if (error) throw error;
      return ok;
    });
    return { client: { models: { generateContent } } as unknown as GoogleGenAI, generateContent };
  }

  it("asks the next free model when one is overloaded or out of quota, and says which one answered", async () => {
    const quota = new ApiError({ message: "Resource has been exhausted", status: 429 });
    const { client, generateContent } = clientFailing(busy, quota);

    const reply = await createGeminiCopyModel(client).complete(request);

    expect(generateContent.mock.calls.map(([sent]) => sent.model)).toEqual([...DEFAULT_COPY_MODELS]);
    expect(reply).toMatchObject({ ending: "complete", model: DEFAULT_COPY_MODELS[2] });
  });

  it("throws when the last model is busy too, or when the request itself is wrong", async () => {
    const allBusy = clientFailing(busy, busy);
    await expect(createGeminiCopyModel(allBusy.client, { models: ["a", "b"] }).complete(request)).rejects.toThrow("high demand");

    const badKey = clientFailing(new ApiError({ message: "API key not valid", status: 400 }));
    await expect(createGeminiCopyModel(badKey.client).complete(request)).rejects.toThrow("API key not valid");
    expect(badKey.generateContent).toHaveBeenCalledTimes(1);
  });
});

describe("Gemini copy model, retries", () => {
  it("does not retry a model that has a next one, and retries only the last", async () => {
    const generateContent = vi.fn<(request: GenerateContentParameters) => Promise<object>>(async () => ({
      text: '{"slogan":"x"}',
      candidates: [{ finishReason: FinishReason.STOP }],
    }));
    const client = { models: { generateContent } } as unknown as GoogleGenAI;
    generateContent.mockRejectedValueOnce(new ApiError({ message: "quota", status: 429 }));

    await createGeminiCopyModel(client, { models: ["first", "last"] }).complete(request);

    const attempts = generateContent.mock.calls.map(([sent]) => sent.config?.httpOptions?.retryOptions?.attempts);
    expect(attempts).toEqual([1, 2]);
  });
});
