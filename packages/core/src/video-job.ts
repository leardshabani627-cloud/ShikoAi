import { z } from "zod";
import { PlatformSchema } from "./platform";
import { ProductSchema } from "./product";
import { PromoCopySchema } from "./promo-copy";

/** Where a job is in the pipeline: url -> product -> copy -> render -> mp4. */
export const VideoJobStatusSchema = z.enum([
  "queued",
  "reading-product",
  "writing-copy",
  "rendering",
  "ready",
  "failed",
]);

export type VideoJobStatus = z.infer<typeof VideoJobStatusSchema>;

/** One request to turn a product link into a promo video. */
export const VideoJobSchema = z.object({
  id: z.uuid(),
  productUrl: z.url(),
  platform: PlatformSchema,
  status: VideoJobStatusSchema,
  createdAt: z.iso.datetime(),
  product: ProductSchema.optional(),
  copy: PromoCopySchema.optional(),
  videoUrl: z.url().optional(),
  error: z.string().optional(),
});

export type VideoJob = z.infer<typeof VideoJobSchema>;
