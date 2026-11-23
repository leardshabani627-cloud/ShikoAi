import { describe, expect, it } from "vitest";
import { contrastRatio, inkOnBrandColor } from "./brand-ink";

describe("inkOnBrandColor", () => {
  it("picks white on dark colours and near-black on light ones", () => {
    expect(inkOnBrandColor("#2B4BD8")).toBe("#FFFFFF");
    expect(inkOnBrandColor("#161514")).toBe("#FFFFFF");
    expect(inkOnBrandColor("#A7C957")).toBe("#161514");
    expect(inkOnBrandColor("#FFE066")).toBe("#161514");
  });

  it("always reaches at least 3:1, the WCAG minimum for large bold text like the price badge", () => {
    for (let r = 0; r <= 255; r += 51) {
      for (let g = 0; g <= 255; g += 51) {
        for (let b = 0; b <= 255; b += 51) {
          const color = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
          expect(contrastRatio(color, inkOnBrandColor(color))).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});
