import { ApiError, FinishReason, type GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { CopyModel, CopyModelReply } from "./copy-model";
import { CopyReplySchema } from "./copy-reply-schema";
import type { SloganRequest } from "./slogan-prompt";

/**
 * Free-tier models, best writing first (checked 2026-11-24). Free models are often busy, so when one
 * is overloaded (503), out of free quota (429) or gone (404), the next one is asked.
 */
export const DEFAULT_COPY_MODELS: readonly string[] = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

/** Statuses that say "try another model", not "this request is wrong". */
const TRY_NEXT_MODEL = new Set([404, 429, 503]);

export interface GeminiCopyModelOptions {
  /** Models to ask, in order. Default DEFAULT_COPY_MODELS. */
  models?: readonly string[];
  /** Per attempt, in ms. Default 45 s. */
  timeoutMs?: number;
}

/** The answer's JSON Schema for Gemini's structured output; `$schema` is left out because Gemini doesn't need it. */
function replyJsonSchema(): Record<string, unknown> {
  const schema: Record<string, unknown> = { ...z.toJSONSchema(CopyReplySchema) };
  delete schema.$schema;
  return schema;
}

/**
 * Asks Gemini for promo copy through Google's official Gen AI SDK, as structured JSON output.
 * The caller creates the client (with the API key) and passes it in.
 */
export function createGeminiCopyModel(client: GoogleGenAI, options: GeminiCopyModelOptions = {}): CopyModel {
  const models = options.models?.length ? options.models : DEFAULT_COPY_MODELS;
  const ask = askGemini(client, replyJsonSchema(), options.timeoutMs ?? 45_000);

  return {
    async complete(request) {
      for (const [index, model] of models.entries()) {
        const isLast = index === models.length - 1;
        try {
          // A busy model is left at once for the next one; only the last one is retried, because the
          // SDK's backoff (it honours the API's retry delay) can wait a minute on a free model.
          return await ask(model, request, isLast ? 2 : 1);
        } catch (error) {
          if (isLast || !(error instanceof ApiError) || !TRY_NEXT_MODEL.has(error.status)) throw error;
        }
      }
      throw new Error("No Gemini model to ask.");
    },
  };
}

function askGemini(client: GoogleGenAI, schema: Record<string, unknown>, timeoutMs: number) {
  return async (model: string, { system, user }: SloganRequest, attempts: number): Promise<CopyModelReply> => {
    const response = await client.models.generateContent({
      model,
      contents: user,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        httpOptions: { timeout: timeoutMs, retryOptions: { attempts } },
      },
    });

    const blocked = response.promptFeedback?.blockReason;
    if (blocked) return { text: null, ending: "refused", reason: blocked, model };
    return { text: response.text?.trim() || null, ...endingOf(response.candidates?.[0]?.finishReason), model };
  };
}

function endingOf(finishReason: FinishReason | undefined): Pick<CopyModelReply, "ending" | "reason"> {
  if (finishReason === undefined || finishReason === FinishReason.STOP) return { ending: "complete" };
  if (finishReason === FinishReason.MAX_TOKENS) return { ending: "cut-off", reason: finishReason };
  return { ending: "refused", reason: finishReason };
}
