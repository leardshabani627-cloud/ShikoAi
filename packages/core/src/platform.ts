import { z } from "zod";

/** Where a video is published. Each id has a preset below. */
export const PlatformSchema = z.enum(["tiktok", "reels", "shorts", "square"]);

export type Platform = z.infer<typeof PlatformSchema>;

export const PLATFORMS: readonly Platform[] = PlatformSchema.options;

/** The shape of the frame. Styles have one layout per aspect. */
export type FrameAspect = "portrait" | "square";

/**
 * Margins (px) the platform's own UI covers: status bar and search on top, caption, handle and
 * buttons at the bottom, the action rail at the side. Text must stay inside them.
 */
export interface SafeArea {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** TikTok's button rail widens near the bottom: from this y down, the right margin is larger. */
  rightBelow?: { y: number; right: number };
}

/** How burned-in captions look on this platform (used once videos get a voice-over). */
export interface CaptionStyle {
  treatment: "highlight" | "box" | "clean";
  fontSizePx: number;
  maxWordsPerLine: number;
  maxLines: number;
  uppercase: boolean;
}

export interface PlatformPreset {
  id: Platform;
  label: string;
  aspect: FrameAspect;
  width: number;
  height: number;
  fps: number;
  /** The platform's upload limit, not our target length (that is 10–15 s). */
  maxDurationSec: number;
  safeArea: SafeArea;
  captionStyle: CaptionStyle;
}

const PORTRAIT = { aspect: "portrait", width: 1080, height: 1920, fps: 30 } as const;

/*
 * Safe areas match the zones `hyperframes check --safe-zone <id>` tests against, scaled to
 * 1080x1920, so our layout tests and HyperFrames' check agree. Upload limits as reported in
 * autoclip's platform notes (checked 2026-09); re-check before relying on them.
 */
export const PLATFORM_PRESETS: Readonly<Record<Platform, PlatformPreset>> = {
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    ...PORTRAIT,
    maxDurationSec: 60 * 60,
    safeArea: { top: 240, bottom: 660, left: 120, right: 120, rightBelow: { y: 840, right: 300 } },
    captionStyle: { treatment: "highlight", fontSizePx: 64, maxWordsPerLine: 4, maxLines: 2, uppercase: false },
  },
  reels: {
    id: "reels",
    label: "Instagram Reels",
    ...PORTRAIT,
    maxDurationSec: 20 * 60,
    safeArea: { top: 269, bottom: 672, left: 65, right: 65 },
    captionStyle: { treatment: "box", fontSizePx: 56, maxWordsPerLine: 5, maxLines: 2, uppercase: false },
  },
  shorts: {
    id: "shorts",
    label: "YouTube Shorts",
    ...PORTRAIT,
    maxDurationSec: 3 * 60,
    safeArea: { top: 288, bottom: 672, left: 48, right: 192 },
    captionStyle: { treatment: "highlight", fontSizePx: 60, maxWordsPerLine: 4, maxLines: 2, uppercase: false },
  },
  square: {
    id: "square",
    label: "Instagram feed (1:1)",
    aspect: "square",
    width: 1080,
    height: 1080,
    fps: 30,
    maxDurationSec: 60 * 60,
    // No app UI covers a feed post: keep text in the 80% title-safe box.
    safeArea: { top: 108, bottom: 108, left: 108, right: 108 },
    captionStyle: { treatment: "clean", fontSizePx: 46, maxWordsPerLine: 6, maxLines: 2, uppercase: false },
  },
};

export function getPlatformPreset(platform: Platform): PlatformPreset {
  return PLATFORM_PRESETS[platform];
}

export const PLATFORM_LABELS: Readonly<Record<Platform, string>> = {
  tiktok: PLATFORM_PRESETS.tiktok.label,
  reels: PLATFORM_PRESETS.reels.label,
  shorts: PLATFORM_PRESETS.shorts.label,
  square: PLATFORM_PRESETS.square.label,
};

/** Our promo length, in seconds, on every platform. */
export const VIDEO_DURATION_SECONDS = { min: 10, max: 15 } as const;
