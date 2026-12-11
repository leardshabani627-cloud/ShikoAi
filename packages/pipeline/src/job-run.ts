import {
  InvalidReplyError,
  QuotaError,
  RefusedError,
  VoiceTooLongError,
  type VideoJob,
  type VideoJobError,
  type VideoJobEvent,
  type VideoJobStep,
  type VideoJobStore,
  type VideoRequest,
} from "@shikoai/core";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type EventBody = DistributiveOmit<VideoJobEvent, "jobId" | "at">;

/** One job while it runs: the record, and a way to report each step. */
export interface JobRun {
  job: VideoJob;
  emit(body: EventBody): void;
  now(): string;
}

/** Gets each event and the job record as it stands then (read it, don't change it). */
export type JobListener = (event: VideoJobEvent, job: Readonly<VideoJob>) => void;

export function startJob(id: string, request: VideoRequest, now: () => Date, onEvent?: JobListener): JobRun {
  const stamp = () => now().toISOString();
  const job: VideoJob = { id, status: "queued", createdAt: stamp(), request, events: [] };
  const emit = (body: EventBody) => {
    const event: VideoJobEvent = { ...body, jobId: id, at: stamp() };
    if (event.type !== "done" && event.type !== "failed") job.status = event.type;
    job.events.push(event);
    onEvent?.(event, job);
  };
  return { job, emit, now: stamp };
}

export function currentStep(job: VideoJob): VideoJobStep {
  return job.status === "queued" || job.status === "done" || job.status === "failed" ? "researching" : job.status;
}

/** The error as the user sees it: a code for the cases the page explains, and a plain message. */
export function jobErrorOf(error: unknown, step: VideoJobStep): VideoJobError {
  if (error instanceof RefusedError) return { step, code: "REFUSED", message: error.reason };
  if (error instanceof QuotaError) return { step, code: "QUOTA", message: error.message };
  if (error instanceof InvalidReplyError) return { step, code: "INVALID_REPLY", message: "The AI's answer could not be used. Please try again." };
  if (error instanceof VoiceTooLongError) return { step, code: "VOICE", message: error.message };
  const message = error instanceof Error ? error.message : String(error);
  if (step === "rendering") return { step, code: "RENDER", message };
  return { step, message };
}

export async function finishJob(run: JobRun, jobs: VideoJobStore, videoPath: string): Promise<string> {
  run.job.status = "done";
  run.job.finishedAt = run.now();
  run.emit({ type: "done", videoPath });
  return jobs.save(run.job);
}

export async function failJob(run: JobRun, jobs: VideoJobStore, error: VideoJobError): Promise<string> {
  run.job.status = "failed";
  run.job.error = error;
  run.job.finishedAt = run.now();
  run.emit({ type: "failed", error });
  return jobs.save(run.job);
}
