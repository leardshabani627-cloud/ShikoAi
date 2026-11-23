import { z } from "zod";

/** Short-video platforms ShikoAi exports to. All of them use 9:16 vertical video. */
export const PlatformSchema = z.enum([
  "tiktok",
  "instagram-reels",
  "youtube-shorts",
]);

export type Platform = z.infer<typeof PlatformSchema>;

export const PLATFORMS: readonly Platform[] = PlatformSchema.options;

export const PLATFORM_LABELS: Readonly<Record<Platform, string>> = {
  tiktok: "TikTok",
  "instagram-reels": "Instagram Reels",
  "youtube-shorts": "YouTube Shorts",
};

/** Output frame every promo video is rendered at: 1080x1920, 9:16. */
export const VIDEO_FRAME = { width: 1080, height: 1920 } as const;

/** Allowed promo length, in seconds. */
export const VIDEO_DURATION_SECONDS = { min: 10, max: 15 } as const;
