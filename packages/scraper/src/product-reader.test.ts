import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { ExtractedProduct } from "./extraction-schema";
import type { ProductPage, ProductPageSource } from "./firecrawl-page-source";
import type { ImageMeasurer } from "./image-picker";
import { createProductReader } from "./product-reader";
import { createFileScrapeCache } from "./scrape-cache";

const URL_ = "https://shop.example.com/products/runner?utm_source=ad";
const CLEAN_URL = "https://shop.example.com/products/runner";

const extracted = (overrides: Partial<ExtractedProduct> = {}): ExtractedProduct => ({
  isProductPage: true,
  name: "Runner Sneaker",
  price: 89.9,
  currency: "€",
  description: "  A light   everyday sneaker. ",
  images: ["https://cdn.example.com/runner-small.jpg", "/media/runner-large.jpg"],
  ...overrides,
});

const page = (overrides: Partial<ProductPage> = {}): ProductPage => ({
  extracted: extracted(),
  pageImages: ["https://cdn.example.com/logo.png", "https://cdn.example.com/banner-wide.jpg"],
  ogImage: "https://cdn.example.com/og.jpg",
  statusCode: 200,
  ...overrides,
});

const SIZES: Record<string, { width: number; height: number }> = {
  "https://cdn.example.com/runner-small.jpg": { width: 600, height: 600 },
  "https://shop.example.com/media/runner-large.jpg": { width: 2000, height: 2000 },
  "https://cdn.example.com/og.jpg": { width: 3000, height: 1600 },
};
const measure: ImageMeasurer = async (url) => SIZES[url] ?? null;

const sourceOf = (load: ProductPageSource["load"]) => ({ load: vi.fn(load) });
const reader = (source: ProductPageSource) => createProductReader({ source, measureImage: measure });

describe("product reader", () => {
  it("returns a validated product: ISO currency, tidy description, largest product-only photo first", async () => {
    const result = await reader(sourceOf(async () => page())).read(URL_);

    expect(result).toEqual({
      ok: true,
      fromCache: false,
      product: {
        url: CLEAN_URL,
        name: "Runner Sneaker",
        price: 89.9,
        currency: "EUR",
        description: "A light everyday sneaker.",
        // Product-only photos first, largest first; then the og:image. Logo and banner are dropped.
        images: [
          "https://shop.example.com/media/runner-large.jpg",
          "https://cdn.example.com/runner-small.jpg",
          "https://cdn.example.com/og.jpg",
        ],
      },
    });
  });

  it.each([
    ["the extraction says it is not a product page", page({ extracted: extracted({ isProductPage: false }) }), "NOT_A_PRODUCT"],
    ["the extraction is empty", page({ extracted: null }), "NOT_A_PRODUCT"],
    ["the shop answers 404", page({ statusCode: 404 }), "NOT_A_PRODUCT"],
    ["the page has no usable photo", page({ extracted: extracted({ images: [] }), pageImages: [], ogImage: undefined }), "NOT_A_PRODUCT"],
    ["there is no price", page({ extracted: extracted({ price: null }) }), "NO_PRICE"],
    ["the price has no known currency", page({ extracted: extracted({ currency: "kr" }) }), "NO_PRICE"],
    ["the shop answers 403", page({ statusCode: 403 }), "BLOCKED"],
  ])("returns a typed error when %s", async (_case, loaded, code) => {
    const result = await reader(sourceOf(async () => loaded)).read(URL_);

    expect(result).toMatchObject({ ok: false, error: { code, url: CLEAN_URL } });
  });

  it.each([
    ["Firecrawl refuses the site", Object.assign(new Error("This website is no longer supported"), { status: 403 }), "BLOCKED"],
    ["the job times out", Object.assign(new Error("Job timed out"), { name: "JobTimeoutError", timeoutSeconds: 60 }), "TIMEOUT"],
    ["the request times out", new Error("Request timed out after 90000ms"), "TIMEOUT"],
    ["the API key is wrong", Object.assign(new Error("Unauthorized: invalid token"), { status: 401 }), "FAILED"],
    ["something odd is thrown", "boom", "FAILED"],
  ])("never throws: %s becomes %s", async (_case, thrown, code) => {
    const result = await reader(sourceOf(async () => Promise.reject(thrown))).read(URL_);

    expect(result).toMatchObject({ ok: false, error: { code } });
  });

  it("treats a redirect to a category page as a product that is gone", async () => {
    const loaded = page({ finalUrl: "https://shop.example.com/collections/mens" });
    const result = await reader(sourceOf(async () => loaded)).read(URL_);

    expect(result).toMatchObject({ ok: false, error: { code: "NOT_A_PRODUCT" } });
  });

  it("keeps the URL a product page redirected to", async () => {
    const loaded = page({ finalUrl: "https://shop.example.com/products/runner-2" });
    const result = await reader(sourceOf(async () => loaded)).read(URL_);

    expect(result).toMatchObject({ ok: true, product: { url: "https://shop.example.com/products/runner-2" } });
  });

  it("reports Firecrawl's 'all engines failed' as BLOCKED", async () => {
    const thrown = new Error("All scraping engines failed to retrieve content from this URL. The website is blocking automated access.");
    const result = await reader(sourceOf(async () => Promise.reject(thrown))).read(URL_);

    expect(result).toMatchObject({ ok: false, error: { code: "BLOCKED" } });
  });

  it("gives up on a page that hangs, as TIMEOUT", async () => {
    const hanging = createProductReader({ source: sourceOf(() => new Promise(() => {})), measureImage: measure, timeoutMs: 20 });

    expect(await hanging.read(URL_)).toMatchObject({ ok: false, error: { code: "TIMEOUT" } });
  });

  it("refuses something that is not an http(s) URL without calling Firecrawl", async () => {
    const source = sourceOf(async () => page());
    const result = await reader(source).read("javascript:alert(1)");

    expect(result).toMatchObject({ ok: false, error: { code: "NOT_A_PRODUCT" } });
    expect(source.load).not.toHaveBeenCalled();
  });
});

describe("product reader cache", () => {
  const cacheIn = () => createFileScrapeCache({ dir: mkdtempSync(path.join(tmpdir(), "shikoai-scrape-")) });

  it("reads a URL once and serves it from the cache after that", async () => {
    const source = sourceOf(async () => page());
    const cached = createProductReader({ source, cache: cacheIn(), measureImage: measure });

    await cached.read(URL_);
    const second = await cached.read(CLEAN_URL);

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(second).toMatchObject({ ok: true, fromCache: true });
  });

  it("tries blocked pages again instead of caching them", async () => {
    const source = sourceOf(async () => page({ statusCode: 429 }));
    const cached = createProductReader({ source, cache: cacheIn(), measureImage: measure });

    await cached.read(URL_);
    await cached.read(URL_);

    expect(source.load).toHaveBeenCalledTimes(2);
  });
});

describe("product reader, listing links", () => {
  it("refuses a category link without calling Firecrawl or the cache", async () => {
    const source = sourceOf(async () => page());
    const result = await reader(source).read("https://shop.example.com/collections/mens");

    expect(result).toMatchObject({ ok: false, error: { code: "NOT_A_PRODUCT" } });
    expect(source.load).not.toHaveBeenCalled();
  });
});
