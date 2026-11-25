import { describe, expect, it } from "vitest";
import { draftFrom, priceFrom, productFrom } from "./product-draft";

const product = {
  url: "https://shop.example.com/p/1",
  name: "Runner",
  price: 19.9,
  currency: "EUR",
  images: ["https://cdn.example.com/a.jpg", "https://cdn.example.com/b.jpg"],
  description: "A light sneaker.",
};

describe("priceFrom", () => {
  it.each([
    ["19,99", 19.99],
    ["19.99", 19.99],
    ["1.299,00", 1299],
    ["1,299.00", 1299],
    ["1299", 1299],
    [" 70 ", 70],
  ])("reads %s as %s", (typed, price) => {
    expect(priceFrom(typed)).toBe(price);
  });

  it.each(["", "abc", "-5", "€19"])("gives NaN for %s", (typed) => {
    expect(priceFrom(typed)).toBeNaN();
  });
});

describe("product draft", () => {
  it("round-trips a product and puts the chosen photo first", () => {
    const draft = { ...draftFrom(product), photo: "https://cdn.example.com/b.jpg" };

    expect(draftFrom(product).price).toBe("19.90");
    expect(productFrom(draft)).toEqual({
      ok: true,
      product: { ...product, images: ["https://cdn.example.com/b.jpg", "https://cdn.example.com/a.jpg"] },
    });
  });

  it("names the fields to fix", () => {
    const draft = { ...draftFrom(product), name: " ", price: "free", photo: "not a link" };

    expect(productFrom(draft)).toEqual({ ok: false, fields: ["name", "price", "photo"] });
  });
});
