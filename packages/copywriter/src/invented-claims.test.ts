import type { Product } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { findInventedClaims } from "./invented-claims";
import { safeDefaultCopy } from "./safe-default-copy";

const product: Product = {
  url: "https://shop.example.com/products/boden",
  name: "Boden Standard N2.6T",
  price: 1424,
  currency: "USD",
  images: ["https://cdn.example.com/boden.jpg"],
  description: "A headless guitar with 6 strings, free of extra weight. Now on sale.",
};

const claimsIn = (slogan: string, shortDescription = "Një kitarë e lehtë pa kokë.") =>
  findInventedClaims({ slogan, shortDescription }, product);

describe("findInventedClaims", () => {
  it("passes copy that only says what the product data says", () => {
    expect(claimsIn("Tingulli yt, pa peshë", "Kitarë pa kokë me 6 tela, model N2.6T.")).toEqual([]);
  });

  it.each([
    ["Vetëm 1424 USD", 'slogan mentions a price or currency ("USD")'],
    ["Tani me 20 lekë më pak", 'slogan mentions a price or currency ("lekë")'],
    ["Ulje 30%", 'slogan mentions a percentage ("%")'],
    ["Ofertë vetëm sot", 'slogan promises an offer ("Ofertë") that the product data does not state'],
    ["Kitara më e mira", 'slogan makes a ranking or guarantee ("më e mira") that the product data does not state'],
    ["The best guitar ever", 'slogan makes a ranking or guarantee ("The best") that the product data does not state'],
    ["Gati për 2026", 'slogan uses the number "2026", which is not in the product data'],
  ])("flags %s", (slogan, problem) => {
    expect(claimsIn(slogan)).toContain(problem);
  });

  it("allows an offer word when the shop's own description uses it", () => {
    expect(claimsIn("Now on sale")).toEqual([]);
  });

  it("matches whole words only, also around ë and ç", () => {
    expect(claimsIn("Falasim ëndrrat")).toEqual([]);
    expect(claimsIn("Muzikë falas")).toEqual(['slogan promises an offer ("falas") that the product data does not state']);
  });
});

describe("safeDefaultCopy", () => {
  it("is valid copy that claims nothing, in the asked language", () => {
    const styles = [{ id: "bold" as const, name: "Bold", description: "Loud." }];

    expect(safeDefaultCopy(product, "sq", styles)).toEqual({
      slogan: "Zbuloje tani",
      shortDescription: "Boden Standard N2.6T",
      styleId: "bold",
      brandColor: "#1F2937",
    });
    expect(findInventedClaims(safeDefaultCopy(product, "en", styles), product)).toEqual([]);
  });

  it("shortens a long product name to the description's word limit", () => {
    const longName = { ...product, name: "One two three four five six seven eight nine ten eleven twelve thirteen" };

    expect(safeDefaultCopy(longName, "en", []).shortDescription).toBe("One two three four five six seven eight nine ten eleven twelve");
  });
});
