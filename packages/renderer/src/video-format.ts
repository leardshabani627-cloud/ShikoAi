import { VIDEO_FRAME, VIDEO_SECONDS } from "@shikoai/core";
import type { VideoProbe } from "./video-probe";

/** Container durations land a frame or two off the timeline length. */
const DURATION_TOLERANCE_SECONDS = 0.1;

export interface VideoFrame {
  width: number;
  height: number;
}

export const PORTRAIT_FRAME: VideoFrame = { width: VIDEO_FRAME.width, height: VIDEO_FRAME.height };

/** Every way a rendered video misses ShikoAi's format (1080×1920, 10–30 s). Empty when it fits. */
export function findVideoFormatProblems(video: VideoProbe, frame: VideoFrame = PORTRAIT_FRAME): string[] {
  const problems: string[] = [];
  const { min, max } = VIDEO_SECONDS;
  if (video.width !== frame.width || video.height !== frame.height) {
    problems.push(`frame is ${video.width}x${video.height}, expected ${frame.width}x${frame.height}`);
  }
  if (video.durationSeconds < min - DURATION_TOLERANCE_SECONDS || video.durationSeconds > max + DURATION_TOLERANCE_SECONDS) {
    problems.push(`length is ${video.durationSeconds.toFixed(2)} s, expected ${min}–${max} s`);
  }
  return problems;
}

export function assertVideoFormat(video: VideoProbe, frame: VideoFrame = PORTRAIT_FRAME): void {
  const problems = findVideoFormatProblems(video, frame);
  if (problems.length === 0) return;
  throw new Error(`Rendered video doesn't fit the format: ${problems.join("; ")}`);
}
