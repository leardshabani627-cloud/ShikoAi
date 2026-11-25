import { z } from "zod";
import type { Product } from "./product";
import { PromoCopySchema, type CopyLanguage } from "./promo-copy";

/** One request to the copywriter: a product read from a shop page, and the language to write in. */
export interface CopyRequest {
  product: Product;
  language: CopyLanguage;
}

/**
 * The copywriter's answer. It always holds valid copy: when the model's answer can't be used,
 * `source` is "fallback" and `problems` says why.
 */
export const CopyResultSchema = z.object({
  copy: PromoCopySchema,
  source: z.enum(["model", "fallback"]),
  /** How many times the model was asked: 1, or 2 after a rejected first answer. */
  attempts: z.number().int().min(1),
  /** Why answers were rejected, oldest first. Empty when the first answer was used. */
  problems: z.array(z.string()),
  /** The model that wrote the copy, when the model's answer was used. */
  model: z.string().optional(),
});

export type CopyResult = z.infer<typeof CopyResultSchema>;

/** Port: writes promo copy for one product. Never throws. */
export interface Copywriter {
  write(request: CopyRequest): Promise<CopyResult>;
}
