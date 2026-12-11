import { InvalidReplyError, RefusedError } from "@shikoai/core";
import { z } from "zod";
import type { ModelClient, ModelRequest } from "./gemini-model";

/** A Zod schema as JSON Schema for Gemini's structured output (`$schema` left out). */
export function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const json: Record<string, unknown> = { ...z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) };
  delete json.$schema;
  return json;
}

type Checked<T> = { ok: true; value: T } | { ok: false; problems: string };

function check<T>(text: string, schema: z.ZodType<T>): Checked<T> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, problems: "The answer was not valid JSON." };
  }
  const refused = typeof raw === "object" && raw !== null && "refused" in raw ? raw.refused : undefined;
  if (typeof refused === "string" && refused.trim()) throw new RefusedError(refused.trim());

  const result = schema.safeParse(raw);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, problems: z.prettifyError(result.error) };
}

/**
 * Asks the model and checks the answer against `schema`. A bad answer gets exactly one repair request that
 * quotes what was wrong; a second bad answer is tried against `lastResort` (when given, a schema that leaves out
 * what can't be used), then throws InvalidReplyError. A non-empty `refused` field throws RefusedError with the model's reason.
 */
export async function askFor<T>(model: ModelClient, request: ModelRequest, schema: z.ZodType<T>, lastResort?: z.ZodType<T>): Promise<T> {
  const first = check(await model.complete(request), schema);
  if (first.ok) return first.value;

  const repair = `${request.user}\n\nYour last answer could not be used:\n${first.problems}\n\nAnswer again with the whole JSON, fixed.`;
  const text = await model.complete({ ...request, user: repair });
  const second = check(text, schema);
  if (second.ok) return second.value;
  const salvaged = lastResort ? check(text, lastResort) : undefined;
  if (salvaged?.ok) return salvaged.value;
  throw new InvalidReplyError(second.problems);
}
