import { z } from "zod";
import { ResearchSchema } from "./research";
import { ScriptSchema } from "./script";
import { ScenePlanSchema } from "./scene-recipe";
import { ShotListSchema } from "./shot-list";
import { VideoRequestSchema } from "./video-request";

/** The steps of a job, in order. */
export const VIDEO_JOB_STEPS = ["researching", "writing", "voicing", "designing", "directing", "building", "checking", "rendering"] as const;
export const VideoJobStepSchema = z.enum(VIDEO_JOB_STEPS);
export type VideoJobStep = z.infer<typeof VideoJobStepSchema>;

export const VideoJobStatusSchema = z.enum(["queued", ...VIDEO_JOB_STEPS, "done", "failed"]);
export type VideoJobStatus = z.infer<typeof VideoJobStatusSchema>;

/** Typed failure codes the page explains in words. */
export const VIDEO_JOB_ERROR_CODES = ["REFUSED", "QUOTA", "INVALID_REPLY", "VOICE", "SCORE", "RENDER", "SETUP"] as const;
export const VideoJobErrorCodeSchema = z.enum(VIDEO_JOB_ERROR_CODES);
export type VideoJobErrorCode = z.infer<typeof VideoJobErrorCodeSchema>;

export const VideoJobErrorSchema = z.object({
  step: VideoJobStepSchema,
  code: VideoJobErrorCodeSchema.optional(),
  message: z.string(),
});
export type VideoJobError = z.infer<typeof VideoJobErrorSchema>;

/** One progress event: a step began (with a short note for the page), or the job ended. */
export const VideoJobEventSchema = z.discriminatedUnion("type", [
  z.object({ type: VideoJobStepSchema, jobId: z.uuid(), at: z.iso.datetime(), note: z.string().optional() }),
  z.object({ type: z.literal("done"), jobId: z.uuid(), at: z.iso.datetime(), videoPath: z.string() }),
  z.object({ type: z.literal("failed"), jobId: z.uuid(), at: z.iso.datetime(), error: VideoJobErrorSchema }),
]);
export type VideoJobEvent = z.infer<typeof VideoJobEventSchema>;

/** The MP4 a job made, as checked with ffprobe. */
export const RenderedVideoFileSchema = z.object({
  path: z.string(),
  width: z.int().positive(),
  height: z.int().positive(),
  durationSeconds: z.number().positive(),
  fps: z.number().positive(),
  sizeBytes: z.int().positive(),
});
export type RenderedVideoFile = z.infer<typeof RenderedVideoFileSchema>;

/** One prompt turned into a video, with everything that went into it. Saved as `output/<jobId>.json`. */
export const VideoJobSchema = z.object({
  id: z.uuid(),
  status: VideoJobStatusSchema,
  createdAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().optional(),
  request: VideoRequestSchema,
  research: ResearchSchema.optional(),
  script: ScriptSchema.optional(),
  /** The places Gemini designed for this video (absent when the design couldn't be used). */
  places: ScenePlanSchema.optional(),
  shots: ShotListSchema.optional(),
  /** Shots the still check changed, as "index: reason". */
  fixes: z.array(z.string()).optional(),
  video: RenderedVideoFileSchema.optional(),
  /** The post text: description, hashtags and sources. */
  captionPath: z.string().optional(),
  error: VideoJobErrorSchema.optional(),
  events: z.array(VideoJobEventSchema),
});
export type VideoJob = z.infer<typeof VideoJobSchema>;
