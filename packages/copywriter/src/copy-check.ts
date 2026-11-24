import { PromoCopySchema, type Product, type PromoCopy, type Style } from "@shikoai/core";
import type { CopyModelReply } from "./copy-model";
import { findInventedClaims } from "./invented-claims";

export type CopyCheck = { ok: true; copy: PromoCopy } | { ok: false; problems: string[] };

const rejected = (...problems: string[]): CopyCheck => ({ ok: false, problems });

/**
 * Turns the model's answer into PromoCopy, or says why it can't be used: no answer, not JSON, the
 * wrong shape or length, a style that wasn't offered, or claims the product data doesn't back up.
 */
export function checkCopyReply(reply: CopyModelReply, product: Product, styles: readonly Style[]): CopyCheck {
  if (reply.ending === "refused") return rejected(`the model declined to answer (${reply.reason ?? "no reason given"})`);
  if (reply.ending === "cut-off") return rejected("the answer was cut off before it was complete");
  if (!reply.text) return rejected("the answer had no text");

  const json = parseJson(reply.text);
  if (json === undefined) return rejected("the answer was not valid JSON");

  const parsed = PromoCopySchema.safeParse(json);
  if (!parsed.success) {
    return rejected(...parsed.error.issues.map((issue) => `${issue.path.join(".") || "answer"}: ${issue.message}`));
  }

  const copy = parsed.data;
  const problems = findInventedClaims(copy, product);
  if (!styles.some((style) => style.id === copy.styleId)) {
    const offered = styles.map((style) => style.id).join(", ");
    problems.unshift(`styleId: "${copy.styleId}" is not one of the styles offered (${offered})`);
  }
  if (problems.length > 0) return rejected(...problems);
  return { ok: true, copy };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
