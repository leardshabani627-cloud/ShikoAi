import { ApiError, FinishReason, ThinkingLevel, type GoogleGenAI, type Part } from "@google/genai";
import { QuotaError, RefusedError } from "@shikoai/core";
import { readFile } from "node:fs/promises";

/** One request to the model: instructions, the task, optional images (file paths) and the answer's JSON Schema. */
export interface ModelRequest {
  system: string;
  user: string;
  images?: readonly string[];
  schema: Record<string, unknown>;
  /** How hard the model thinks: "minimal" for sorting, "low" for writing. Default: the model's own. */
  thinking?: "minimal" | "low" | "high";
}

/** The model as the director sees it: a request in, the answer's raw text out. */
export interface ModelClient {
  complete(request: ModelRequest): Promise<string>;
}

/** Free-tier models, best first. GEMINI_MODEL in .env replaces the list. */
export const DEFAULT_MODELS: readonly string[] = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

/** Statuses that say "try another model": gone (404), out of free quota (429), server error or busy (500, 503), too slow (504). */
const TRY_NEXT_MODEL = new Set([404, 429, 500, 503, 504]);
const BUSY_PAUSE_MS = 4000;
/** A model that timed out is skipped this long: free-tier models stay slow for minutes at a time. */
const REST_AFTER_TIMEOUT_MS = 5 * 60_000;

export interface GeminiModelOptions {
  models?: readonly string[];
  /** Per attempt, in ms. Default 90 s. */
  timeoutMs?: number;
  /** How to wait before the second round when every model was busy (tests pass a no-op). */
  pause?: (ms: number) => Promise<void>;
  /** Gets one line per model call: model, seconds, outcome. */
  log?: (line: string) => void;
  /** The clock for resting models (tests pass their own). */
  now?: () => number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Gemini through the official SDK, as structured JSON. Each model is asked in order; when all were
 * busy the list is tried once more; when all were out of quota, QuotaError. Blocked → RefusedError.
 */
export function createGeminiModel(client: GoogleGenAI, options: GeminiModelOptions = {}): ModelClient {
  const models = options.models?.length ? options.models : DEFAULT_MODELS;
  const timeoutMs = options.timeoutMs ?? 90_000;
  const pause = options.pause ?? sleep;
  const now = options.now ?? Date.now;
  const ask = askGemini(client);
  const restingUntil = new Map<string, number>();
  // The models not resting after a timeout; the last one in the list is always asked.
  const awake = () => models.filter((model, index) => index === models.length - 1 || (restingUntil.get(model) ?? 0) <= now());

  return {
    async complete(request) {
      let lastError: unknown;
      for (let round = 0; round < 2; round += 1) {
        const statuses: number[] = [];
        for (const model of awake()) {
          // A slow model hands over sooner; the last one in the list gets the full time.
          const limit = model === models.at(-1) ? timeoutMs : Math.round(timeoutMs * 0.6);
          const started = Date.now();
          try {
            const text = await ask(model, request, limit);
            options.log?.(`gemini ${model} ${((Date.now() - started) / 1000).toFixed(1)} s ok`);
            return text;
          } catch (error) {
            const status = statusOf(error);
            options.log?.(`gemini ${model} ${((Date.now() - started) / 1000).toFixed(1)} s ${status ?? "error"}`);
            if (status === undefined || !TRY_NEXT_MODEL.has(status)) throw error;
            if (status === 504) restingUntil.set(model, now() + REST_AFTER_TIMEOUT_MS);
            statuses.push(status);
            lastError = error;
          }
        }
        if (statuses.every((status) => status === 429)) throw new QuotaError();
        if (round === 0) await pause(BUSY_PAUSE_MS);
      }
      throw lastError;
    },
  };
}

/** The HTTP status of an API error; a client-side timeout counts as 504. */
function statusOf(error: unknown): number | undefined {
  if (error instanceof ApiError) return error.status;
  if (error instanceof Error && /abort|timed? ?out/i.test(`${error.name} ${error.message}`)) return 504;
  return undefined;
}

async function imageParts(paths: readonly string[]): Promise<Part[]> {
  return Promise.all(
    paths.map(async (path) => ({
      inlineData: { mimeType: path.endsWith(".png") ? "image/png" : "image/jpeg", data: (await readFile(path)).toString("base64") },
    })),
  );
}

const LEVELS = { minimal: ThinkingLevel.MINIMAL, low: ThinkingLevel.LOW, high: ThinkingLevel.HIGH } as const;

function askGemini(client: GoogleGenAI) {
  const send = async (model: string, request: ModelRequest, timeout: number, thinking: boolean) => {
    const parts: Part[] = [{ text: request.user }, ...(await imageParts(request.images ?? []))];
    return client.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: request.system,
        responseMimeType: "application/json",
        responseJsonSchema: request.schema,
        ...(thinking && request.thinking ? { thinkingConfig: { thinkingLevel: LEVELS[request.thinking] } } : {}),
        httpOptions: { timeout, retryOptions: { attempts: 1 } },
      },
    });
  };

  return async (model: string, request: ModelRequest, timeout: number): Promise<string> => {
    // A model that doesn't take a thinking level answers 400; it is asked again without one.
    const response = await send(model, request, timeout, true).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 400 && request.thinking) return send(model, request, timeout, false);
      throw error;
    });
    const blocked = response.promptFeedback?.blockReason;
    if (blocked) throw new RefusedError(`This request was blocked by the AI's safety rules (${blocked}).`);
    const finish = response.candidates?.[0]?.finishReason;
    const refusedBy = [FinishReason.SAFETY, FinishReason.PROHIBITED_CONTENT, FinishReason.BLOCKLIST, FinishReason.SPII];
    if (finish && refusedBy.includes(finish)) throw new RefusedError(`The AI refused to write this (${finish}).`);
    return response.text?.trim() ?? "";
  };
}
