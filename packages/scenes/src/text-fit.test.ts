import { describe, expect, it } from "vitest";
import { getStyle } from "./style-registry";
import { fitText, lineWidthPx, linesAllowed, textHeightPx, textWidthPx, type TextBox, wrapText } from "./text-fit";

// The real 9:16 boxes of the "clean" style: name 600 × 180 px, price pill 600 px (524 px of text).
const { name: nameBox, price: priceBox, slogan: sloganBox } = getStyle("clean").layouts.portrait.textBoxes;

/** The overflow rule every fitted text must meet: no line wider, no block taller than its box. */
function expectFits(text: string, box: TextBox) {
  const fitted = fitText(text, box);
  expect(fitted.lines.length).toBeLessThanOrEqual(linesAllowed(box, fitted.fontSizePx));
  for (const line of fitted.lines) {
    expect(lineWidthPx(line, box, fitted.fontSizePx)).toBeLessThanOrEqual(textWidthPx(box));
  }
  expect(textHeightPx(box, fitted)).toBeLessThanOrEqual(box.heightPx);
  return fitted;
}

describe("fitText overflow rules", () => {
  it("keeps a short name at the largest size, on one line, unchanged", () => {
    const fitted = expectFits("Aurora Glow Serum", nameBox);

    expect(fitted).toMatchObject({ fontSizePx: 64, truncated: false, text: "Aurora Glow Serum" });
    expect(fitted.lines).toHaveLength(1);
  });

  it("wraps a longer name before it shrinks it", () => {
    const fitted = expectFits("Rosehip Facial Oil with Vitamin C", nameBox);

    expect(fitted.fontSizePx).toBe(64);
    expect(fitted.lines).toHaveLength(2);
    expect(fitted.truncated).toBe(false);
  });

  it("shrinks a long name when wrapping alone is not enough", () => {
    const fitted = expectFits("Nordlys Wireless Noise-Cancelling Over-Ear Headphones, Midnight Blue", nameBox);

    expect(fitted.fontSizePx).toBeLessThan(64);
    expect(fitted.truncated).toBe(false);
  });

  it("shortens a name that does not fit even at the smallest size, ending with an ellipsis at a word", () => {
    const name =
      "Nordlys Wireless Noise-Cancelling Over-Ear Headphones with 40-Hour Battery Life, Fast Charging, Foldable Travel Case and Two Spare Cushions";
    const fitted = expectFits(name, nameBox);

    expect(fitted.fontSizePx).toBe(44);
    expect(fitted.truncated).toBe(true);
    expect(fitted.text.endsWith("…")).toBe(true);
    expect(name.startsWith(fitted.text.slice(0, -1))).toBe(true);
    expect(fitted.text.at(-2)).not.toBe(" ");
  });

  it("shrinks rather than split a long word, when a smaller size keeps it whole", () => {
    const boldSlogan = getStyle("bold").layouts.portrait.textBoxes.slogan;
    const fitted = expectFits("Përjeto qartësi të jashtëzakonshme tingulli.", boldSlogan);

    expect(fitted.lines).toContain("jashtëzakonshme");
    for (const line of fitted.lines) {
      expect(lineWidthPx(line, boldSlogan, fitted.fontSizePx)).toBeLessThanOrEqual(textWidthPx(boldSlogan));
    }
  });

  it("breaks a single word that is wider than the box instead of letting it overflow", () => {
    const fitted = expectFits("Supercalifragilisticexpialidociousproductname", nameBox);

    expect(fitted.lines.length).toBeGreaterThan(1);
  });

  it("fits a long slogan in at most four lines", () => {
    const slogan = "Silence the city and keep the music playing all day long, on every commute and every flight";
    const fitted = expectFits(slogan, sloganBox);

    expect(fitted.lines.length).toBeLessThanOrEqual(4);
  });

  it("never lets a price wrap: it shrinks on one line", () => {
    expect(expectFits("$149.00", priceBox).fontSizePx).toBe(48);
    expect(expectFits("12.345.678,90 €", priceBox).lines).toHaveLength(1);
  });

  it("holds for names of every length", () => {
    const words = ["Ultra", "Soft", "Merino", "Wool", "Crew-Neck", "Sweater", "for", "Men", "XL", "Navy"];
    for (let count = 1; count <= 40; count++) {
      const name = Array.from({ length: count }, (_, i) => words[i % words.length]).join(" ");
      expectFits(name, nameBox);
    }
  });

  it("treats runs of whitespace as one space", () => {
    expect(fitText("  Aurora \n Glow\tSerum ", nameBox).text).toBe("Aurora Glow Serum");
  });
});

describe("wrapText", () => {
  it("puts every word on a line in order", () => {
    const lines = wrapText("one two three four five six seven eight nine ten", { ...nameBox, widthPx: 300 }, 64);

    expect(lines.join(" ")).toBe("one two three four five six seven eight nine ten");
  });
});
