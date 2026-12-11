import { z } from "zod";

/** One display word and when the voice says it, in seconds. `line` counts from 1. */
export const WordTimingSchema = z.object({
  w: z.string().min(1),
  s: z.number().min(0),
  e: z.number().min(0),
  line: z.int().min(1),
});
export type WordTiming = z.infer<typeof WordTimingSchema>;

/** One spoken line and when it is said. */
export const SegmentSchema = z.object({ start: z.number().min(0), end: z.number().min(0), text: z.string() });
export type Segment = z.infer<typeof SegmentSchema>;

export const VoiceTrackSchema = z.object({
  wavPath: z.string().min(1),
  words: z.array(WordTimingSchema).min(1),
  segments: z.array(SegmentSchema).min(1),
  durationSeconds: z.number().positive(),
});
export type VoiceTrack = z.infer<typeof VoiceTrackSchema>;
