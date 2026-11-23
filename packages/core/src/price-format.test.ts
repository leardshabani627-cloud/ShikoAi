import { describe, expect, it } from "vitest";
import { formatPrice, priceLocale } from "./price-format";

/** Intl puts no-break spaces (U+00A0, U+202F) inside prices; compare them as plain spaces. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

describe("formatPrice", () => {
  it.each([
    [19.99, "EUR", "19,99 €"],
    [1234.5, "EUR", "1.234,50 €"],
    [149, "USD", "$149.00"],
    [24.5, "GBP", "£24.50"],
    [89.9, "CHF", "CHF 89.90"],
    [2480, "JPY", "￥2,480"],
    [650, "ALL", "650 Lekë"],
    [12500, "ALL", "12 500 Lekë"],
    [59.99, "PLN", "59,99 zł"],
  ])("formats %d %s as %s", (amount, currency, expected) => {
    expect(plain(formatPrice(amount, currency))).toBe(expected);
  });

  it("keeps the number and the symbol together with a no-break space", () => {
    const price = formatPrice(19.99, "EUR");

    expect(price).not.toContain(" ");
    expect(price).toMatch(/19,99[\u00a0\u202f]€/);
  });

  it("rounds to the currency's own decimals", () => {
    expect(plain(formatPrice(19.999, "EUR"))).toBe("20,00 €");
    expect(plain(formatPrice(2480.4, "JPY"))).toBe("￥2,480");
  });

  it("falls back to English conventions for currencies without a mapped locale", () => {
    expect(priceLocale("KRW")).toBe("en-US");
    expect(plain(formatPrice(12000, "KRW"))).toBe("₩12,000");
  });

  it("rejects unknown currencies and impossible amounts", () => {
    expect(() => formatPrice(10, "XYZ")).toThrow(/Unsupported currency/);
    expect(() => formatPrice(-1, "EUR")).toThrow(RangeError);
    expect(() => formatPrice(Number.NaN, "EUR")).toThrow(RangeError);
  });
});
