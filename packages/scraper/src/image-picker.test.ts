import { describe, expect, it } from "vitest";
import { collectCandidates, pickProductImages, rankCandidates } from "./image-picker";

const sources = {
  extracted: ["/img/front.jpg", "https://cdn.shop.test/img/side.jpg", "https://cdn.shop.test/img/front.jpg"],
  ogImage: "https://cdn.shop.test/social-card.jpg",
  pageImages: [
    "https://cdn.shop.test/brand-logo.png",
    "https://cdn.shop.test/icons/cart.svg",
    "https://cdn.shop.test/payment-visa.png",
    "data:image/gif;base64,R0lGOD",
    "https://cdn.shop.test/lifestyle.jpg",
  ],
  pageUrl: "https://cdn.shop.test/products/chair",
};

describe("collectCandidates", () => {
  it("resolves, dedupes and drops logos, icons, SVGs, payment badges and non-http images", () => {
    expect(collectCandidates(sources).map((candidate) => candidate.url)).toEqual([
      "https://cdn.shop.test/img/front.jpg",
      "https://cdn.shop.test/img/side.jpg",
      "https://cdn.shop.test/social-card.jpg",
      "https://cdn.shop.test/lifestyle.jpg",
    ]);
  });

  it("marks only the extraction's photos as product-only", () => {
    expect(collectCandidates(sources).map((candidate) => candidate.productOnly)).toEqual([true, true, false, false]);
  });
});

describe("rankCandidates", () => {
  it("puts product-only photos first, largest first, and drops tiny or strip-shaped images", () => {
    const ranked = rankCandidates([
      { url: "small-product", productOnly: true, size: { width: 400, height: 400 } },
      { url: "huge-banner", productOnly: false, size: { width: 4000, height: 3000 } },
      { url: "large-product", productOnly: true, size: { width: 1600, height: 1600 } },
      { url: "thumbnail", productOnly: true, size: { width: 120, height: 120 } },
      { url: "strip", productOnly: true, size: { width: 2400, height: 300 } },
      { url: "unknown-size", productOnly: true, size: null },
    ]);

    expect(ranked.map((candidate) => candidate.url)).toEqual(["large-product", "small-product", "unknown-size", "huge-banner"]);
  });
});

describe("pickProductImages", () => {
  it("measures every candidate and survives a failing measurement", async () => {
    const images = await pickProductImages(sources, async (url) => {
      if (url.endsWith("side.jpg")) throw new Error("network down");
      return url.endsWith("front.jpg") ? { width: 1200, height: 1200 } : { width: 1600, height: 900 };
    });

    expect(images[0]).toBe("https://cdn.shop.test/img/front.jpg");
    expect(images).toContain("https://cdn.shop.test/img/side.jpg");
  });
});
