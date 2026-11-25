// What the browser sees of a video job. Shared by the route handlers and the page.
import type { Platform, StyleId, VideoJobStatus } from "@shikoai/core";

/** Error codes the page turns into friendly messages, in Shqip and English. */
export const ERROR_CODES = [
  "INVALID_URL",
  "INVALID_INPUT",
  "NOT_A_PRODUCT",
  "NO_PRICE",
  "BLOCKED",
  "TIMEOUT",
  "FAILED",
  "IMAGE_FAILED",
  "RENDER_FAILED",
  "SETUP",
  "JOB_NOT_FOUND",
  "NETWORK",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiError {
  code: ErrorCode;
  /** Technical detail, shown folded away for whoever debugs. */
  detail?: string;
}

export interface JobView {
  id: string;
  status: VideoJobStatus;
  /** When each step started (ISO), for the progress bar. */
  startedAt: Partial<Record<"queued" | "writing" | "rendering", string>>;
  error?: ApiError;
  slogan?: string;
  copyByModel?: boolean;
  styleId?: StyleId;
  styleChosenBy?: "ai" | "user";
  platform: Platform;
  video?: { url: string; downloadUrl: string; width: number; height: number; durationSeconds: number };
}
