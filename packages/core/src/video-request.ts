import { z } from "zod";

/** Shortest and longest video ShikoAi makes, in seconds. */
export const VIDEO_SECONDS = { min: 10, max: 30 } as const;

/** Shortest and longest prompt, in letters: a few words up to a long description (about 500 words). */
export const PROMPT_LETTERS = { min: 3, max: 3000 } as const;

/** What a person asks for: an idea in their own words and, optionally, a length. */
export const VideoRequestSchema = z.object({
  prompt: z.string().trim().min(PROMPT_LETTERS.min).max(PROMPT_LETTERS.max),
  seconds: z.int().min(VIDEO_SECONDS.min).max(VIDEO_SECONDS.max).default(VIDEO_SECONDS.max),
});

export type VideoRequest = z.infer<typeof VideoRequestSchema>;
export type VideoRequestInput = z.input<typeof VideoRequestSchema>;

/** The video frame: 9:16 at 1080×1920, 30 fps. */
export const VIDEO_FRAME = { width: 1080, height: 1920, fps: 30 } as const;

/** Text stays inside this band (px from the top) so platform buttons never cover it. */
export const SAFE_BAND = { top: 240, bottom: 1680, left: 60, right: 140 } as const;
