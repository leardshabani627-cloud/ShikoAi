import { describe, expect, it } from "vitest";
import { SceneDataSchema } from "./scene-data";

const valid = {
  name: "Aurora Glow Serum",
  price: 29.9,
  currency: "EUR",
  imageUrl: "https://shop.example.com/serum.jpg",
  slogan: "Glow that lasts all day.",
  brandColor: "#E4572E",
};

const rejects = (overrides: Record<string, unknown>) =>
  !SceneDataSchema.safeParse({ ...valid, ...overrides }).success;

describe("SceneDataSchema", () => {
  it("accepts a complete product, with or without a logo", () => {
    expect(SceneDataSchema.safeParse(valid).success).toBe(true);
    expect(SceneDataSchema.safeParse({ ...valid, logoUrl: "https://shop.example.com/logo.svg" }).success).toBe(true);
  });

  it("collapses whitespace in text", () => {
    const data = SceneDataSchema.parse({ ...valid, name: "  Aurora \n\t Glow   Serum " });

    expect(data.name).toBe("Aurora Glow Serum");
  });

  it("rejects empty or very long text", () => {
    expect(rejects({ name: "   " })).toBe(true);
    expect(rejects({ name: "x".repeat(161) })).toBe(true);
    expect(rejects({ slogan: "x".repeat(121) })).toBe(true);
  });

  it("rejects bad prices and currencies", () => {
    expect(rejects({ price: -1 })).toBe(true);
    expect(rejects({ price: Number.POSITIVE_INFINITY })).toBe(true);
    expect(rejects({ currency: "eur" })).toBe(true);
    expect(rejects({ currency: "XYZ" })).toBe(true);
  });

  it("only takes #RRGGBB brand colours", () => {
    expect(rejects({ brandColor: "red" })).toBe(true);
    expect(rejects({ brandColor: "#E45" })).toBe(true);
    expect(rejects({ brandColor: "#E4572E; background: url(x)" })).toBe(true);
  });

  it("only takes http(s) and file: media URLs", () => {
    expect(rejects({ imageUrl: "javascript:alert(1)" })).toBe(true);
    expect(rejects({ imageUrl: "data:image/png;base64,AAAA" })).toBe(true);
    expect(rejects({ logoUrl: "ftp://shop.example.com/logo.png" })).toBe(true);
    expect(rejects({ imageUrl: "file:///samples/serum.svg" })).toBe(false);
  });
});
