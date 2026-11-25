import type { CopyRequest, CopyResult, Copywriter, Style } from "@shikoai/core";
import { setTimeout as sleep } from "node:timers/promises";
import { checkCopyReply } from "./copy-check";
import type { CopyModel, CopyModelReply } from "./copy-model";
import { safeDefaultCopy } from "./safe-default-copy";
import { buildSloganRequest, type SloganRequest } from "./slogan-prompt";

export interface CopywriterOptions {
  model: CopyModel;
  /** The styles the model may choose from, with the descriptions it reads (from @shikoai/scenes). */
  styles: readonly Style[];
  /**
   * When the model can't be reached at all (every free model busy), wait this long and ask once
   * more before using the safe default. Default 6 s; tests pass 0.
   */
  busyRetryDelayMs?: number;
}

/** A rejected first answer is sent back once with what was wrong; after that the safe default is used. */
const MAX_ATTEMPTS = 2;
const BUSY_RETRY_DELAY_MS = 6_000;

/** Writes promo copy with a language model. Never throws: an unusable answer ends in safe default copy. */
export function createCopywriter(options: CopywriterOptions): Copywriter {
  if (options.styles.length === 0) throw new Error("The copywriter needs at least one style to choose from.");

  return { write: (request) => writeCopy(request, options) };
}

async function writeCopy({ product, language }: CopyRequest, options: CopywriterOptions): Promise<CopyResult> {
  const { model, styles } = options;
  const problems: string[] = [];
  let lastProblems: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const request = buildSloganRequest(product, language, styles, lastProblems);
    const reply = await askEvenIfBusy(model, request, options.busyRetryDelayMs ?? BUSY_RETRY_DELAY_MS, problems);
    if (!reply) return { copy: safeDefaultCopy(product, language, styles), source: "fallback", attempts: attempt, problems };

    const check = checkCopyReply(reply, product, styles);
    if (check.ok) return { copy: check.copy, source: "model", attempts: attempt, problems, model: reply.model };

    lastProblems = check.problems;
    problems.push(...check.problems);
  }

  return { copy: safeDefaultCopy(product, language, styles), source: "fallback", attempts: MAX_ATTEMPTS, problems };
}

/**
 * The model's reply. When it can't be reached (each try is noted in `problems`), waits and asks once
 * more: free models are often busy for a few seconds at a time. Undefined when both tries fail.
 */
async function askEvenIfBusy(
  model: CopyModel,
  request: SloganRequest,
  delayMs: number,
  problems: string[],
): Promise<CopyModelReply | undefined> {
  for (let tries = 1; tries <= 2; tries += 1) {
    try {
      return await model.complete(request);
    } catch (error) {
      problems.push(`the model could not be reached: ${error instanceof Error ? error.message : String(error)}`);
      if (tries === 1) await sleep(delayMs);
    }
  }
  return undefined;
}
