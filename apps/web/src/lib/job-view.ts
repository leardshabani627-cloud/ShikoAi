// What the browser sees of a video job. Shared by the route handlers and the page.
import type { VideoJobStatus, VideoJobStep } from "@shikoai/core";

/** Error codes the page turns into friendly messages, in Shqip and English. */
export const ERROR_CODES = [
  "INVALID_INPUT",
  "REFUSED",
  "QUOTA",
  "INVALID_REPLY",
  "VOICE",
  "RENDER_FAILED",
  "FAILED",
  "SETUP",
  "JOB_NOT_FOUND",
  "NETWORK",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiError {
  code: ErrorCode;
  /** For REFUSED, the reason shown to the user; otherwise technical detail, folded away. */
  detail?: string;
}

/** The six steps the page shows: "Facts · Script · Voice · Scenes · Check · Render". */
export const VISIBLE_STEPS = ["facts", "script", "voice", "scenes", "check", "render"] as const;
export type VisibleStep = (typeof VISIBLE_STEPS)[number];
export type StepState = "todo" | "doing" | "done";

/** Each pipeline step under the visible step it belongs to (directing and building are both "Scenes"). */
export const STEP_OF: Record<VideoJobStep, VisibleStep> = {
  researching: "facts",
  writing: "script",
  voicing: "voice",
  designing: "scenes",
  directing: "scenes",
  building: "scenes",
  checking: "check",
  rendering: "render",
};

/** The state of every visible step for a job's status; `failedAt` is the step a failed job stopped on. */
export function stepStates(status: VideoJobStatus, failedAt?: VideoJobStep): { id: VisibleStep; state: StepState }[] {
  const current = status === "failed" ? failedAt : status === "queued" || status === "done" ? undefined : status;
  const at = current ? VISIBLE_STEPS.indexOf(STEP_OF[current]) : status === "done" ? VISIBLE_STEPS.length : -1;
  return VISIBLE_STEPS.map((id, index) => ({
    id,
    state: index < at ? "done" : index === at && status !== "failed" ? "doing" : "todo",
  }));
}

export interface JobView {
  id: string;
  status: VideoJobStatus;
  steps: { id: VisibleStep; state: StepState }[];
  /** How many jobs run before this one (0 = next). Only while queued. */
  queuePlace?: number;
  /** When the job was queued, and when its current step started (ISO). */
  queuedAt: string;
  stepStartedAt?: string;
  prompt: string;
  title?: string;
  hook?: string;
  /** What the first built place shows, once the places are designed. */
  place?: string;
  /** The scene stills so far (one per shot), once the still check has run. */
  stills?: string[];
  error?: ApiError;
  video?: { url: string; downloadUrl: string; width: number; height: number; durationSeconds: number };
  captionUrl?: string;
}
