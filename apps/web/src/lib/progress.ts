// How far along a job looks, for the progress bar: real steps, smoothed by the time each usually takes.
import type { JobView, VisibleStep } from "./job-view";

/** Typical seconds per visible step on the free Gemini tier and a laptop render. */
export const TYPICAL_SECONDS: Record<VisibleStep, number> = { facts: 40, script: 30, voice: 25, scenes: 60, check: 120, render: 90 };
const TOTAL = Object.values(TYPICAL_SECONDS).reduce((sum, s) => sum + s, 0);

/** 0–100. Never reaches 100 before the job is done; the running step fills up to 90% of its share. */
export function progressPercent(job: JobView, nowMs: number): number {
  if (job.status === "done") return 100;
  let seconds = 0;
  for (const step of job.steps) {
    if (step.state === "done") seconds += TYPICAL_SECONDS[step.id];
    if (step.state !== "doing" || !job.stepStartedAt) continue;
    const elapsed = Math.max(0, (nowMs - Date.parse(job.stepStartedAt)) / 1000);
    seconds += Math.min(0.9, elapsed / TYPICAL_SECONDS[step.id]) * TYPICAL_SECONDS[step.id];
  }
  return Math.max(2, Math.min(99, (seconds / TOTAL) * 100));
}

/** About how many seconds are left: the typical time of the steps to come; a step running long keeps 10% of its share. */
export function secondsLeft(job: JobView, nowMs: number): number {
  if (job.status === "done") return 0;
  let seconds = 0;
  for (const step of job.steps) {
    if (step.state === "todo") seconds += TYPICAL_SECONDS[step.id];
    if (step.state !== "doing") continue;
    const elapsed = job.stepStartedAt ? Math.max(0, (nowMs - Date.parse(job.stepStartedAt)) / 1000) : 0;
    seconds += Math.max(TYPICAL_SECONDS[step.id] * 0.1, TYPICAL_SECONDS[step.id] - elapsed);
  }
  return Math.round(seconds);
}
