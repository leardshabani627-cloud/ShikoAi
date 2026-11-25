import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readCurrencyCode } from "./currency-reading";
import { describeRedirect, isListingUrl } from "./page-redirect";
import { normalizeProductUrl } from "./product-url";
import { createFileScrapeCache } from "./scrape-cache";

describe("readCurrencyCode", () => {
  it.each([
    ["EUR", "EUR"],
    ["eur", "EUR"],
    ["€", "EUR"],
    ["$", "USD"],
    ["£", "GBP"],
    ["Lekë", "ALL"],
    ["zł", "PLN"],
  ])("reads %s as %s", (input, code) => {
    expect(readCurrencyCode(input)).toBe(code);
  });

  it.each(["kr", "XYZ", "", null, undefined])("gives up on %s", (input) => {
    expect(readCurrencyCode(input)).toBeNull();
  });
});

describe("normalizeProductUrl", () => {
  it("drops fragments and tracking parameters and lower-cases the host, keeping real parameters", () => {
    expect(normalizeProductUrl(" https://Shop.Example.com/p/1?variant=42&utm_source=x&fbclid=y#reviews ")).toBe(
      "https://shop.example.com/p/1?variant=42",
    );
  });

  it("refuses anything that is not http(s)", () => {
    expect(normalizeProductUrl("ftp://shop.example.com/p/1")).toBeNull();
    expect(normalizeProductUrl("not a url")).toBeNull();
  });
});

describe("describeRedirect", () => {
  const product = "https://shop.test/products/tree-runner";

  it.each([
    ["https://shop.test/collections/mens", true],
    ["https://shop.test/product-category/guitars/", true],
    ["https://shop.test/search?q=runner", true],
    ["https://shop.test/collections/mens/products/tree-runner-2", false],
    ["https://shop.test/products/tree-runner-2", false],
    ["https://other.test/collections/mens", false],
  ])("a redirect to %s is a listing: %s", (finalUrl, toListing) => {
    expect(describeRedirect(product, finalUrl).toListing).toBe(toListing);
  });

  it("keeps the requested URL when there was no redirect", () => {
    expect(describeRedirect(product, undefined)).toEqual({ finalUrl: product, toListing: false });
  });
});

describe("file scrape cache", () => {
  const notAProduct = {
    ok: false as const,
    error: { code: "NOT_A_PRODUCT" as const, message: "category page", url: "https://shop.example.com/c" },
  };

  it("keeps an entry for 24 hours and then forgets it", async () => {
    let now = 1_000_000;
    const cache = createFileScrapeCache({ dir: mkdtempSync(path.join(tmpdir(), "shikoai-cache-")), now: () => now });

    await cache.set("https://shop.example.com/c", notAProduct);
    now += 23 * 60 * 60 * 1000;
    expect(await cache.get("https://shop.example.com/c")).toEqual(notAProduct);

    now += 2 * 60 * 60 * 1000;
    expect(await cache.get("https://shop.example.com/c")).toBeUndefined();
  });

  it("misses for a URL it never saw", async () => {
    const cache = createFileScrapeCache({ dir: mkdtempSync(path.join(tmpdir(), "shikoai-cache-")) });
    expect(await cache.get("https://shop.example.com/unknown")).toBeUndefined();
  });
});

describe("isListingUrl", () => {
  it.each([
    "https://www.allbirds.com/collections/mens",
    "https://shop.test/en-us/collections/mens/shoes",
    "https://shop.test/product-category/guitars/",
    "https://shop.test/category/coffee",
    "https://shop.test/search?q=runner",
    "https://shop.test/shop",
  ])("knows %s lists products", (url) => {
    expect(isListingUrl(url)).toBe(true);
  });

  it.each([
    "https://www.allbirds.com/products/mens-tree-runner-nz-rugged-beige",
    "https://shop.test/collections/mens/products/tree-runner",
    "https://shop.test/shop/blue-cotton-shirt/extra",
    "https://strandbergguitars.com/en-US/product/boden-standard-n26t",
    "https://store.webkul.com/Prestashop-Product-Combinations-Table-View.html",
    "https://www.kaufland.de/product/149959951/",
    "https://www.etsy.com/listing/1055780345",
  ])("keeps %s as a possible product", (url) => {
    expect(isListingUrl(url)).toBe(false);
  });
});
