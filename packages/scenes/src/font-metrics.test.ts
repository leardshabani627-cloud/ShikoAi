import { describe, expect, it } from "vitest";
import { charAdvanceEm, FONT_FACES } from "./font-metrics";
import { estimateTextWidth } from "./text-fit";

describe("font metrics", () => {
  it("has a width for every printable ASCII character in every font", () => {
    for (const font of FONT_FACES) {
      for (let code = 0x20; code <= 0x7e; code++) {
        expect(charAdvanceEm(font, String.fromCharCode(code))).toBeGreaterThan(0);
      }
    }
  });

  it("knows a condensed face from a wide one", () => {
    const text = "AURORA GLOW SERUM";
    const gothic = estimateTextWidth(text, 100, "league-gothic-400");
    const inter = estimateTextWidth(text, 100, "inter-700");
    const archivo = estimateTextWidth(text, 100, "archivo-black-400");

    expect(gothic).toBeLessThan(inter * 0.7);
    expect(archivo).toBeGreaterThan(inter);
  });

  it("measures letters outside the table by their base letter", () => {
    expect(charAdvanceEm("inter-700", "ș")).toBe(charAdvanceEm("inter-700", "s"));
    expect(charAdvanceEm("inter-700", "Ł")).toBeGreaterThan(0);
  });

  it("adds letter-spacing to every character", () => {
    const plain = estimateTextWidth("PRICE", 40, "inter-400");
    const spaced = estimateTextWidth("PRICE", 40, "inter-400", 0.16);

    expect(spaced - plain).toBeCloseTo(5 * 0.16 * 40 * 1.02, 5);
  });
});
