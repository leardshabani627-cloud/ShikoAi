import type { VideoJob, VideoJobError } from "@shikoai/core";
import type { ApiError, ErrorCode, JobView } from "@/lib/job-view";

const READ_ERROR_CODES: readonly string[] = ["NOT_A_PRODUCT", "NO_PRICE", "BLOCKED", "TIMEOUT", "FAILED"];

/** A job's error as a code the page can explain. */
export function apiErrorOf(error: VideoJobError): ApiError {
  if (error.step === "scraping" && error.code && READ_ERROR_CODES.includes(error.code)) {
    return { code: error.code as ErrorCode, detail: error.message };
  }
  if (error.message.startsWith("No product image")) return { code: "IMAGE_FAILED", detail: error.message };
  return { code: error.step === "rendering" ? "RENDER_FAILED" : "FAILED", detail: error.message };
}

/** The page's view of a job record: progress, the copy, and where to watch and download the video. */
export function toJobView(job: VideoJob, queuedAt = job.createdAt): JobView {
  const startedAt: JobView["startedAt"] = { queued: queuedAt };
  for (const event of job.events) {
    if (event.type === "writing" || event.type === "rendering") startedAt[event.type] = event.at;
  }
  const base = `/api/videos/${job.id}/file`;

  return {
    id: job.id,
    status: job.status,
    startedAt,
    error: job.error ? apiErrorOf(job.error) : undefined,
    slogan: job.copy?.copy.slogan,
    copyByModel: job.copy ? job.copy.source === "model" : undefined,
    styleId: job.styleId,
    styleChosenBy: job.styleChosenBy,
    platform: job.request.platform,
    video: job.video && {
      url: base,
      downloadUrl: `${base}?download=1`,
      width: job.video.width,
      height: job.video.height,
      durationSeconds: job.video.durationSeconds,
    },
  };
}
