import type { ProductReadErrorCode } from "@shikoai/core";

const TIMEOUT_TEXT = /timed?[ -]?out|ETIMEDOUT|ECONNABORTED|deadline exceeded/i;
/** Firecrawl says "All scraping engines failed" when every engine, stealth proxy included, was turned away. */
const BLOCKED_TEXT =
  /block(ed|ing)|forbidden|captcha|anti-?bot|access denied|not allowed|no longer supported|unsupported (site|website)|robots\.txt|all scraping engines failed/i;

interface ErrorLike {
  name?: unknown;
  message?: unknown;
  code?: unknown;
  status?: unknown;
  timeoutSeconds?: unknown;
}

function describeError(error: unknown): { text: string; status?: number; isJobTimeout: boolean } {
  if (typeof error !== "object" || error === null) return { text: String(error), isJobTimeout: false };

  const like = error as ErrorLike;
  const text = [like.name, like.code, like.message].filter((part) => typeof part === "string").join(" ");
  const status = typeof like.status === "number" ? like.status : undefined;
  return { text, status, isJobTimeout: like.name === "JobTimeoutError" || typeof like.timeoutSeconds === "number" };
}

/** Sorts an error thrown while loading a page (by the Firecrawl SDK or the network) into our codes. */
export function classifyLoadError(error: unknown): ProductReadErrorCode {
  const { text, status, isJobTimeout } = describeError(error);
  if (isJobTimeout || status === 408 || status === 504 || TIMEOUT_TEXT.test(text)) return "TIMEOUT";
  if (status === 403 || status === 429 || status === 451 || BLOCKED_TEXT.test(text)) return "BLOCKED";
  return "FAILED";
}

/** A readable one-line reason for an error, for the typed error's message. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message.split("\n")[0] ?? error.name;
  return String(error);
}

/** Sorts the HTTP status the shop answered with into our codes; null when the page loaded fine. */
export function classifyPageStatus(statusCode: number | undefined): ProductReadErrorCode | null {
  if (statusCode === undefined || statusCode < 400) return null;
  if (statusCode === 404 || statusCode === 410) return "NOT_A_PRODUCT";
  if (statusCode === 408 || statusCode === 504) return "TIMEOUT";
  if ([401, 403, 429, 451, 503].includes(statusCode)) return "BLOCKED";
  return "FAILED";
}
