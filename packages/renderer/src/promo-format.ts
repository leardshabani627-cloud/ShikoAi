import { VIDEO_DURATION_SECONDS, VIDEO_FRAME } from "@shikoai/core";
import type { VideoProbe } from "./video-probe";

/** Container durations land a frame or two off the timeline length. */
const DURATION_TOLERANCE_SECONDS = 0.1;

/** Every way a rendered video misses the promo format (1080x1920, 10–15 s). Empty when it fits. */
export function findPromoFormatProblems(video: VideoProbe): string[] {
  const problems: string[] = [];
  const { width, height } = VIDEO_FRAME;
  const { min, max } = VIDEO_DURATION_SECONDS;

  if (video.width !== width || video.height !== height) {
    problems.push(`frame is ${video.width}x${video.height}, expected ${width}x${height}`);
  }

  const tooShort = video.durationSeconds < min - DURATION_TOLERANCE_SECONDS;
  const tooLong = video.durationSeconds > max + DURATION_TOLERANCE_SECONDS;
  if (tooShort || tooLong) {
    problems.push(`length is ${video.durationSeconds.toFixed(2)} s, expected ${min}–${max} s`);
  }

  return problems;
}

/** Throws when a rendered video misses the promo format. */
export function assertPromoFormat(video: VideoProbe): void {
  const problems = findPromoFormatProblems(video);
  if (problems.length === 0) return;

  throw new Error(`Rendered video is not a valid promo: ${problems.join("; ")}`);
}
