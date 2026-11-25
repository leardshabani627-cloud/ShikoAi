// How far along a job looks, for the progress bar: real steps, smoothed by the time each usually takes.
import type { JobView } from "./job-view";

/** Typical seconds per step on the free Gemini tier and a laptop render. */
const TYPICAL_SECONDS = { writing: 25, rendering: 80 } as const;

/** 0–100. Never reaches 100 before the job is done. */
export function progressPercent(job: JobView, nowMs: number): number {
  if (job.status === "done") return 100;
  const step = job.status === "writing" || job.status === "rendering" ? job.status : undefined;
  const startedAt = step && job.startedAt[step];
  if (!step || !startedAt) return 3;

  const share = Math.min(1, (nowMs - Date.parse(startedAt)) / 1000 / TYPICAL_SECONDS[step]);
  return step === "writing" ? 5 + 25 * share : 30 + 66 * share;
}
