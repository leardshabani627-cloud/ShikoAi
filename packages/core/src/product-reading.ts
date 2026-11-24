import type { Product } from "./product";

/**
 * Why a product page could not be read:
 * - NOT_A_PRODUCT: the page is not one product for sale (a category, a blog post, a 404), or has no photo.
 * - NO_PRICE: a product, but no price or no currency could be found.
 * - BLOCKED: the shop refused the request (bot protection, 403, 429, unsupported site).
 * - TIMEOUT: the page did not load in time.
 * - FAILED: anything else (bad API key, no credits, network error); the message says what.
 */
export const PRODUCT_READ_ERROR_CODES = ["NOT_A_PRODUCT", "NO_PRICE", "BLOCKED", "TIMEOUT", "FAILED"] as const;

export type ProductReadErrorCode = (typeof PRODUCT_READ_ERROR_CODES)[number];

export interface ProductReadError {
  code: ProductReadErrorCode;
  message: string;
  url: string;
}

/** Reading a product page never throws: it ends in a product or a typed error. */
export type ProductReadResult =
  | { ok: true; product: Product; fromCache: boolean }
  | { ok: false; error: ProductReadError };

/** Port: reads one product page. Implemented by @shikoai/scraper. */
export interface ProductReader {
  read(url: string): Promise<ProductReadResult>;
}
