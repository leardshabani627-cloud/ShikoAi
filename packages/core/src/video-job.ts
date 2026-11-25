import { z } from "zod";
import { CopyResultSchema } from "./copy-writing";
import { PlatformSchema } from "./platform";
import { ProductSchema } from "./product";
import { CopyLanguageSchema } from "./promo-copy";
import { SceneDataSchema } from "./scene-data";
import { StyleIdSchema } from "./style";

/** What a user asks for: a product link, where the video goes, the language, and optionally a style. */
export const MakeVideoRequestSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  platform: PlatformSchema,
  lang: CopyLanguageSchema,
  /** Leave out to use the style the AI picks for the product. */
  styleId: StyleIdSchema.optional(),
  /**
   * The product as the user checked and edited it (read earlier from `url`). When given, the page
   * is not read again and the job starts at writing; its first image is the one shown.
   */
  product: ProductSchema.optional(),
});

export type MakeVideoRequest = z.infer<typeof MakeVideoRequestSchema>;

/** The steps of a job, in order. */
export const VIDEO_JOB_STEPS = ["scraping", "writing", "rendering"] as const;

export const VideoJobStepSchema = z.enum(VIDEO_JOB_STEPS);

export type VideoJobStep = z.infer<typeof VideoJobStepSchema>;

/** Where a job is: queued, in one of the steps, done or failed. */
export const VideoJobStatusSchema = z.enum(["queued", ...VIDEO_JOB_STEPS, "done", "failed"]);

export type VideoJobStatus = z.infer<typeof VideoJobStatusSchema>;

/** Why a job failed: the step, the typed code when there is one (e.g. "BLOCKED"), and a message. */
export const VideoJobErrorSchema = z.object({
  step: VideoJobStepSchema,
  code: z.string().optional(),
  message: z.string(),
});

export type VideoJobError = z.infer<typeof VideoJobErrorSchema>;

const stamp = { jobId: z.uuid(), at: z.iso.datetime() };

/**
 * One progress event. A job sends scraping (unless the request brought the product), writing and
 * rendering in order, then done or failed.
 */
export const VideoJobEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("scraping"), ...stamp, url: z.string() }),
  z.object({ type: z.literal("writing"), ...stamp, productName: z.string(), lang: CopyLanguageSchema }),
  z.object({
    type: z.literal("rendering"),
    ...stamp,
    styleId: StyleIdSchema,
    styleChosenBy: z.enum(["ai", "user"]),
    platform: PlatformSchema,
  }),
  z.object({ type: z.literal("done"), ...stamp, videoPath: z.string() }),
  z.object({ type: z.literal("failed"), ...stamp, error: VideoJobErrorSchema }),
]);

export type VideoJobEvent = z.infer<typeof VideoJobEventSchema>;

/** The MP4 a job made, as the renderer checked it. */
export const RenderedVideoFileSchema = z.object({
  path: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationSeconds: z.number().positive(),
  fps: z.number().positive(),
  sizeBytes: z.number().int().positive(),
});

export type RenderedVideoFile = z.infer<typeof RenderedVideoFileSchema>;

/**
 * One request to turn a product link into a promo video, with everything that went into it:
 * the request, the product as read, the copy, the style, the local image, the scene data and the
 * video. Saved next to the MP4 as `<jobId>.json`.
 */
export const VideoJobSchema = z.object({
  id: z.uuid(),
  status: VideoJobStatusSchema,
  createdAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().optional(),
  request: MakeVideoRequestSchema,
  product: ProductSchema.optional(),
  copy: CopyResultSchema.optional(),
  styleId: StyleIdSchema.optional(),
  styleChosenBy: z.enum(["ai", "user"]).optional(),
  /** The product image, downloaded before rendering. */
  imagePath: z.string().optional(),
  /** Exactly what the scene template was filled with. */
  scene: SceneDataSchema.optional(),
  video: RenderedVideoFileSchema.optional(),
  error: VideoJobErrorSchema.optional(),
  events: z.array(VideoJobEventSchema),
});

export type VideoJob = z.infer<typeof VideoJobSchema>;
