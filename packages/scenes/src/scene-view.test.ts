import { SceneDataSchema, type SceneDataInput } from "@shikoai/core";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSlotValues } from "./scene-view";
import { getStyle } from "./style-registry";
import { fillTemplate } from "./template-fill";

const clean = getStyle("clean");
const template = readFileSync(path.join(clean.directory, "index.html"), "utf8");
const assets = { productImage: "assets/product.svg" };

const product = (overrides: Partial<SceneDataInput> = {}) =>
  SceneDataSchema.parse({
    name: "Aurora Glow Serum",
    price: 19.99,
    currency: "EUR",
    imageUrl: "https://shop.example.com/serum.jpg",
    slogan: "Glow that lasts all day.",
    brandColor: "#E4572E",
    ...overrides,
  });

const fill = (data = product(), logo?: string) =>
  fillTemplate(template, buildSlotValues(data, { ...assets, logo }, clean.textBoxes));

describe("clean template filled with product data", () => {
  it("leaves no slot unfilled", () => {
    expect(fill()).not.toMatch(/\{\{/);
  });

  it("shows the price formatted for its currency", () => {
    const values = buildSlotValues(product({ price: 19.99, currency: "EUR" }), assets, clean.textBoxes);

    expect(String(values.priceText).replace(/\u00a0/g, " ")).toBe("19,99 €");
  });

  it("escapes HTML in every text field", () => {
    const html = fill(
      product({
        name: "<script>alert('name')</script>",
        slogan: `"><img src=x onerror=alert(1)>`,
      }),
    );

    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;alert(&#39;name&#39;)&lt;/script&gt;");
  });

  it("gives a long name a smaller font than a short one, and keeps the CSS line clamp in step", () => {
    const short = buildSlotValues(product(), assets, clean.textBoxes);
    const long = buildSlotValues(
      product({ name: "Nordlys Wireless Noise-Cancelling Over-Ear Headphones with 40-Hour Battery Life" }),
      assets,
      clean.textBoxes,
    );

    expect(Number(long.nameFontPx)).toBeLessThan(Number(short.nameFontPx));
    expect(Number(long.nameMaxLines)).toBeGreaterThanOrEqual(2);
  });

  it("shows the logo only when there is one", () => {
    expect(fill()).not.toContain('id="end-logo"');
    expect(fill(product(), "assets/logo.svg")).toContain('<img id="end-logo" src="assets/logo.svg"');
  });

  it("puts dark text on a light brand colour and white text on a dark one", () => {
    expect(buildSlotValues(product({ brandColor: "#A7C957" }), assets, clean.textBoxes).accentInk).toBe("#161514");
    expect(buildSlotValues(product({ brandColor: "#2B4BD8" }), assets, clean.textBoxes).accentInk).toBe("#FFFFFF");
  });

  it("refuses a price too long for the badge instead of cutting it", () => {
    const data = product({ price: 1e24, currency: "IDR" });

    expect(() => buildSlotValues(data, assets, clean.textBoxes)).toThrow(/too long/);
  });
});
