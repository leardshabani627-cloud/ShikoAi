import {
  ProductSchema,
  type ProductReadErrorCode,
  type ProductReader,
  type ProductReadResult,
} from "@shikoai/core";
import { readCurrencyCode } from "./currency-reading";
import { ExtractedProductSchema, type ExtractedProduct } from "./extraction-schema";
import type { ProductPage, ProductPageSource } from "./firecrawl-page-source";
import { measureImageOverHttp } from "./image-measure";
import { pickProductImages, type ImageMeasurer } from "./image-picker";
import { describeRedirect, isListingUrl } from "./page-redirect";
import { normalizeProductUrl } from "./product-url";
import { classifyLoadError, classifyPageStatus, errorMessage } from "./read-failure";
import type { ScrapeCache } from "./scrape-cache";

export interface ProductReaderOptions {
  source: ProductPageSource;
  /** Results to reuse for 24 h. Without it every read scrapes again. */
  cache?: ScrapeCache;
  /** How image sizes are measured. Default: the first 64 KB over HTTP. */
  measureImage?: ImageMeasurer;
  /** The longest a page load may take before it counts as TIMEOUT, in ms. Default 120 s. */
  timeoutMs?: number;
}

/** Errors that come back the same tomorrow are cached; blocked pages and timeouts are tried again. */
const CACHEABLE_ERRORS: readonly ProductReadErrorCode[] = ["NOT_A_PRODUCT", "NO_PRICE"];
const DEFAULT_TIMEOUT_MS = 120_000;

/** Rejects with a "timed out" error when the promise takes longer than `ms` (the SDK's own timeout can hang). */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`Page load timed out after ${Math.round(ms / 1000)} s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const failure = (code: ProductReadErrorCode, message: string, url: string): ProductReadResult => ({
  ok: false,
  error: { code, message, url },
});

/** Reads product pages into validated Products. `read` never throws: it returns a product or a typed error. */
export function createProductReader(options: ProductReaderOptions): ProductReader {
  return {
    async read(rawUrl) {
      try {
        return await readProduct(rawUrl, options);
      } catch (error) {
        return failure("FAILED", errorMessage(error), rawUrl);
      }
    },
  };
}

async function readProduct(rawUrl: string, options: ProductReaderOptions): Promise<ProductReadResult> {
  const url = normalizeProductUrl(rawUrl);
  if (!url) return failure("NOT_A_PRODUCT", "Not an http(s) URL", rawUrl);
  // Before the cache and Firecrawl: the extraction would pick the first product of the grid.
  if (isListingUrl(url)) return failure("NOT_A_PRODUCT", "The link opens a list of products (category, collection or search), not one product", url);

  const cached = await options.cache?.get(url).catch(() => undefined);
  if (cached) return cached.ok ? { ...cached, fromCache: true } : cached;

  let page: ProductPage;
  try {
    page = await withTimeout(options.source.load(url), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  } catch (error) {
    return failure(classifyLoadError(error), errorMessage(error), url);
  }

  const result = await productFromPage(page, url, options.measureImage ?? measureImageOverHttp);
  if (result.ok || CACHEABLE_ERRORS.includes(result.error.code)) {
    await options.cache?.set(url, result).catch(() => undefined);
  }
  return result;
}

async function productFromPage(page: ProductPage, url: string, measure: ImageMeasurer): Promise<ProductReadResult> {
  const statusCode = classifyPageStatus(page.statusCode);
  if (statusCode) return failure(statusCode, `The shop answered HTTP ${page.statusCode}`, url);

  const redirect = describeRedirect(url, page.finalUrl);
  if (redirect.toListing) {
    return failure("NOT_A_PRODUCT", `The shop redirected to a listing page (${redirect.finalUrl}): the product is gone`, url);
  }

  const parsed = ExtractedProductSchema.safeParse(page.extracted);
  if (!parsed.success) return failure("NOT_A_PRODUCT", "No product data found on the page", url);

  const extracted = parsed.data;
  const problem = checkExtraction(extracted, url);
  if (problem) return problem;

  const images = await pickProductImages(
    { extracted: extracted.images, ogImage: page.ogImage, pageImages: page.pageImages, pageUrl: redirect.finalUrl },
    measure,
  );
  if (images.length === 0) return failure("NOT_A_PRODUCT", "No product photo found on the page", url);

  const product = ProductSchema.safeParse({
    url: redirect.finalUrl,
    name: extracted.name,
    price: extracted.price,
    currency: readCurrencyCode(extracted.currency),
    images,
    description: (extracted.description ?? "").replace(/\s+/g, " ").trim(),
  });
  if (!product.success) return failure("NOT_A_PRODUCT", `Unusable product data: ${product.error.issues[0]?.message}`, url);
  return { ok: true, product: product.data, fromCache: false };
}

/** The checks that decide between a product, NOT_A_PRODUCT and NO_PRICE. */
function checkExtraction(extracted: ExtractedProduct, url: string): ProductReadResult | null {
  if (!extracted.isProductPage || !extracted.name?.trim()) {
    return failure("NOT_A_PRODUCT", "The page does not sell one specific product", url);
  }
  if (extracted.price === null || extracted.price <= 0) return failure("NO_PRICE", "No price found on the page", url);
  if (!readCurrencyCode(extracted.currency)) {
    return failure("NO_PRICE", `Found the price ${extracted.price} but not its currency (${extracted.currency ?? "none"})`, url);
  }
  return null;
}
