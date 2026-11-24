import type { CopyRequest, CopyResult, Copywriter, Style } from "@shikoai/core";
import { checkCopyReply } from "./copy-check";
import type { CopyModel, CopyModelReply } from "./copy-model";
import { safeDefaultCopy } from "./safe-default-copy";
import { buildSloganRequest, type SloganRequest } from "./slogan-prompt";

export interface CopywriterOptions {
  model: CopyModel;
  /** The styles the model may choose from, with the descriptions it reads (from @shikoai/scenes). */
  styles: readonly Style[];
}

/** A rejected first answer is sent back once with what was wrong; after that the safe default is used. */
const MAX_ATTEMPTS = 2;

/** Writes promo copy with a language model. Never throws: an unusable answer ends in safe default copy. */
export function createCopywriter(options: CopywriterOptions): Copywriter {
  if (options.styles.length === 0) throw new Error("The copywriter needs at least one style to choose from.");

  return { write: (request) => writeCopy(request, options) };
}

async function writeCopy({ product, language }: CopyRequest, { model, styles }: CopywriterOptions): Promise<CopyResult> {
  const problems: string[] = [];
  let lastProblems: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const reply = await ask(model, buildSloganRequest(product, language, styles, lastProblems));
    // The SDK has already retried network errors, rate limits and overloads; asking again won't help.
    if (typeof reply === "string") {
      problems.push(reply);
      return { copy: safeDefaultCopy(product, language, styles), source: "fallback", attempts: attempt, problems };
    }

    const check = checkCopyReply(reply, product, styles);
    if (check.ok) return { copy: check.copy, source: "model", attempts: attempt, problems, model: reply.model };

    lastProblems = check.problems;
    problems.push(...check.problems);
  }

  return { copy: safeDefaultCopy(product, language, styles), source: "fallback", attempts: MAX_ATTEMPTS, problems };
}

/** The model's reply, or why it could not be reached. */
async function ask(model: CopyModel, request: SloganRequest): Promise<CopyModelReply | string> {
  try {
    return await model.complete(request);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `the model could not be reached: ${reason}`;
  }
}
