import { describe, expect, it } from "vitest";
import { ProductSchema } from "./product";

describe("ProductSchema", () => {
  it("accepts a product with only the required fields", () => {
    const result = ProductSchema.safeParse({
      url: "https://shop.example.com/p/sneaker",
      title: "Runner Sneaker",
      imageUrls: [],
    });

    expect(result.success).toBe(true);
  });

  it("rejects a product without a title", () => {
    const result = ProductSchema.safeParse({
      url: "https://shop.example.com/p/sneaker",
      title: "",
      imageUrls: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a price with a currency that is not a 3-letter code", () => {
    const result = ProductSchema.safeParse({
      url: "https://shop.example.com/p/sneaker",
      title: "Runner Sneaker",
      price: { amount: 49.9, currency: "euro" },
      imageUrls: [],
    });

    expect(result.success).toBe(false);
  });
});
