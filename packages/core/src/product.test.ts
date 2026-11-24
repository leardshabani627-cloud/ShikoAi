import { describe, expect, it } from "vitest";
import { ProductSchema } from "./product";

const product = {
  url: "https://shop.example.com/p/sneaker",
  name: "Runner Sneaker",
  price: 89.9,
  currency: "EUR",
  images: ["https://cdn.example.com/sneaker-1200.jpg"],
  description: "",
};

describe("ProductSchema", () => {
  it("accepts a product with a name, a price, a currency and a photo", () => {
    expect(ProductSchema.safeParse(product).success).toBe(true);
  });

  it("rejects a product without a name, price or photo", () => {
    expect(ProductSchema.safeParse({ ...product, name: "  " }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...product, price: -1 }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...product, images: [] }).success).toBe(false);
  });

  it("only takes ISO currency codes and http(s) photos", () => {
    expect(ProductSchema.safeParse({ ...product, currency: "€" }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...product, images: ["file:///etc/passwd"] }).success).toBe(false);
  });
});
