import { z } from "zod";
import { SourceSchema } from "./research";

/** The light and weather of a shot or a whole video. Ready sets list the moods they can show. */
export const MOODS = ["sunset", "haze", "fog", "day", "battle", "night", "dawn", "storm", "gold", "winter", "space", "studio", "neon", "noon"] as const;
export const MoodSchema = z.enum(MOODS);
export type Mood = z.infer<typeof MoodSchema>;

/**
 * One spoken line. `display` is what the captions show (digits, diacritics); `spoken` is what the
 * voice reads ("1443" → "fourteen forty-three"). Both have the same words in the same order, except
 * where `display` uses digits or names the voice says differently.
 */
export const ScriptLineSchema = z.object({
  display: z.string().trim().min(1).max(160),
  spoken: z.string().trim().min(1).max(220),
});
export type ScriptLine = z.infer<typeof ScriptLineSchema>;

/** A checkable statement in the script: sourced, or told as a legend. */
export const ClaimSchema = z.object({
  text: z.string().min(1),
  status: z.enum(["sourced", "legend"]),
});
export type Claim = z.infer<typeof ClaimSchema>;

/** The post text that goes with the video. Sources live here, never on the video. */
export const CaptionPackageSchema = z.object({
  description: z.string().min(1).max(600),
  hashtags: z.array(z.string().regex(/^#\S+$/)).min(3).max(15),
  sources: z.array(SourceSchema),
});
export type CaptionPackage = z.infer<typeof CaptionPackageSchema>;

export const ScriptSchema = z.object({
  title: z.string().trim().min(1).max(60),
  /** Big text on frame 0; also the first spoken line, or a short cut of it. */
  hook: z.string().trim().min(1).max(60),
  lines: z.array(ScriptLineSchema).min(2).max(12),
  claims: z.array(ClaimSchema),
  caption: CaptionPackageSchema,
  mood: MoodSchema,
  fiction: z.boolean(),
});
export type Script = z.infer<typeof ScriptSchema>;

/** How many words a script may have for a length: about 2.3 spoken words per second. */
export function spokenWordBudget(seconds: number): { min: number; max: number } {
  return { min: Math.round(seconds * 1.8), max: Math.round(seconds * 2.5) };
}

export function countSpokenWords(lines: readonly ScriptLine[]): number {
  return lines.reduce((sum, line) => sum + line.spoken.split(/\s+/).filter(Boolean).length, 0);
}
