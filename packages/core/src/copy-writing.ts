import type { Product } from "./product";
import type { CopyLanguage, PromoCopy } from "./promo-copy";

/** One request to the copywriter: a product read from a shop page, and the language to write in. */
export interface CopyRequest {
  product: Product;
  language: CopyLanguage;
}

/**
 * The copywriter's answer. It always holds valid copy: when the model's answer can't be used,
 * `source` is "fallback" and `problems` says why.
 */
export interface CopyResult {
  copy: PromoCopy;
  source: "model" | "fallback";
  /** How many times the model was asked: 1, or 2 after a rejected first answer. */
  attempts: number;
  /** Why answers were rejected, oldest first. Empty when the first answer was used. */
  problems: string[];
  /** The model that wrote the copy, when the model's answer was used. */
  model?: string;
}

/** Port: writes promo copy for one product. Never throws. */
export interface Copywriter {
  write(request: CopyRequest): Promise<CopyResult>;
}
