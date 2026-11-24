import { PLATFORM_PRESETS, VIDEO_DURATION_SECONDS } from "@shikoai/core";
import type { VideoProbe } from "./video-probe";

/** Container durations land a frame or two off the timeline length. */
const DURATION_TOLERANCE_SECONDS = 0.1;

export interface VideoFrame {
  width: number;
  height: number;
}

/** 9:16, the frame of TikTok, Reels and Shorts. */
export const PORTRAIT_FRAME: VideoFrame = {
  width: PLATFORM_PRESETS.tiktok.width,
  height: PLATFORM_PRESETS.tiktok.height,
};

/** Every way a rendered video misses the promo format (the expected frame, 10–15 s). Empty when it fits. */
export function findPromoFormatProblems(video: VideoProbe, frame: VideoFrame = PORTRAIT_FRAME): string[] {
  const problems: string[] = [];
  const { min, max } = VIDEO_DURATION_SECONDS;

  if (video.width !== frame.width || video.height !== frame.height) {
    problems.push(`frame is ${video.width}x${video.height}, expected ${frame.width}x${frame.height}`);
  }

  const tooShort = video.durationSeconds < min - DURATION_TOLERANCE_SECONDS;
  const tooLong = video.durationSeconds > max + DURATION_TOLERANCE_SECONDS;
  if (tooShort || tooLong) {
    problems.push(`length is ${video.durationSeconds.toFixed(2)} s, expected ${min}–${max} s`);
  }

  return problems;
}

/** Throws when a rendered video misses the promo format. */
export function assertPromoFormat(video: VideoProbe, frame: VideoFrame = PORTRAIT_FRAME): void {
  const problems = findPromoFormatProblems(video, frame);
  if (problems.length === 0) return;

  throw new Error(`Rendered video is not a valid promo: ${problems.join("; ")}`);
}
