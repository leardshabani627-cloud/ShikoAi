import Firecrawl from "@mendable/firecrawl-js";
import { EXTRACTION_JSON_SCHEMA, EXTRACTION_PROMPT } from "./extraction-schema";

/** What one scrape of a product page gives us, before any validation. */
export interface ProductPage {
  /** Firecrawl's structured extraction with our schema; validated by the reader. */
  extracted: unknown;
  /** Every image URL on the page. */
  pageImages: string[];
  ogImage?: string;
  /** The HTTP status the shop answered with. */
  statusCode?: number;
  /** The URL after redirects. */
  finalUrl?: string;
}

/** Port: loads one page. Throws on failure; the reader sorts the error into a typed code. */
export interface ProductPageSource {
  load(url: string): Promise<ProductPage>;
}

export interface FirecrawlSourceOptions {
  /** How long Firecrawl may spend on one page, in ms. Default 60 s. */
  pageTimeoutMs?: number;
}

/**
 * Loads product pages with the official Firecrawl SDK: structured JSON extraction with our schema,
 * plus the page's images and metadata. "auto" proxy retries blocked pages with a stealth proxy.
 */
export function createFirecrawlPageSource(apiKey: string, options: FirecrawlSourceOptions = {}): ProductPageSource {
  const pageTimeoutMs = options.pageTimeoutMs ?? 60_000;
  // maxRetries must stay ≥ 1: with 0 the SDK (4.54) throws "Unexpected HTTP client error" before sending.
  const client = new Firecrawl({ apiKey, timeoutMs: pageTimeoutMs + 30_000, maxRetries: 1 });

  return {
    async load(url) {
      const document = await client.scrape(url, {
        formats: [{ type: "json", schema: EXTRACTION_JSON_SCHEMA, prompt: EXTRACTION_PROMPT }, "images"],
        onlyMainContent: false,
        proxy: "auto",
        timeout: pageTimeoutMs,
      });
      return {
        extracted: document.json,
        pageImages: document.images ?? [],
        ogImage: document.metadata?.ogImage,
        statusCode: document.metadata?.statusCode,
        finalUrl: document.metadata?.url ?? document.metadata?.sourceURL,
      };
    },
  };
}
