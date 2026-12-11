import type { VideoJob, VideoJobError } from "@shikoai/core";
import { stepStates, type ApiError, type JobView } from "@/lib/job-view";

/** A job's error as a code the page can explain. A refusal keeps its reason, for the user to read. */
export function apiErrorOf(error: VideoJobError): ApiError {
  switch (error.code) {
    case "REFUSED":
      return { code: "REFUSED", detail: error.message };
    case "QUOTA":
    case "INVALID_REPLY":
    case "VOICE":
      return { code: error.code, detail: error.message };
    case "RENDER":
      return { code: "RENDER_FAILED", detail: error.message };
    case "SETUP":
      return { code: "SETUP", detail: error.message };
    default:
      return { code: "FAILED", detail: error.message };
  }
}

/** The page's view of a job record: the steps, the title, and where to watch, download and copy. */
export function toJobView(job: VideoJob, queuedAt = job.createdAt, queuePlace?: number): JobView {
  const base = `/api/videos/${job.id}`;
  return {
    id: job.id,
    status: job.status,
    steps: stepStates(job.status, job.error?.step),
    queuePlace: job.status === "queued" ? queuePlace : undefined,
    queuedAt,
    stepStartedAt: job.events.at(-1)?.at,
    prompt: job.request.prompt,
    title: job.script?.title,
    hook: job.script?.hook,
    place: job.places?.places[0]?.about,
    error: job.error ? apiErrorOf(job.error) : undefined,
    video: job.video && {
      url: `${base}/file`,
      downloadUrl: `${base}/file?download=1`,
      width: job.video.width,
      height: job.video.height,
      durationSeconds: job.video.durationSeconds,
    },
    captionUrl: job.captionPath ? `${base}/caption` : undefined,
  };
}
