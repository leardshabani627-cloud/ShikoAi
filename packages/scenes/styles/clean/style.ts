import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";
import type { TextBox } from "../../src/text-fit";

type Type = Pick<TextBox, "font" | "lineHeight" | "letterSpacingEm" | "maxLines" | "padEm">;

const HEADLINE: Type = { font: "inter-700", lineHeight: 1.08, letterSpacingEm: -0.025 };
const SLOGAN: Type = { font: "inter-700", lineHeight: 1.05, letterSpacingEm: -0.03, maxLines: 4 };
const END_NAME: Type = { font: "inter-700", lineHeight: 1.1, letterSpacingEm: -0.02 };
const PILL: Type = { font: "inter-700", lineHeight: 1, maxLines: 1, padEm: 0 };
const PRICE_LINE: Type = { font: "inter-400", lineHeight: 1, maxLines: 1 };

/** White and minimal: one product card, a soft slow zoom, calm fades. 12 s. */
export const cleanStyle: SceneStyle = {
  meta: {
    id: "clean",
    name: "Clean",
    description:
      "White and minimal: one product card, a soft slow zoom, calm fades. Suits beauty, home, tech and everyday products.",
  },
  // Not new URL(".", import.meta.url): bundlers such as Next's Turbopack read that as an asset to bundle.
  directory: path.dirname(fileURLToPath(import.meta.url)),
  durationSeconds: 12,
  ctaText: "Shop now",
  layouts: {
    // 9:16 · text in x 180–780 under the photo card (y 220–940); end card stacked in the centre.
    portrait: {
      stylesheet: "portrait.css",
      textBoxes: {
        name: { ...HEADLINE, x: 180, y: 948, widthPx: 600, heightPx: 180, fontSizesPx: [64, 56, 50, 44], anchor: "bottom" },
        price: { ...PILL, x: 180, y: 1150, widthPx: 600, heightPx: 88, padXPx: 38, fontSizesPx: [48, 42, 36, 30] },
        slogan: { ...SLOGAN, x: 180, y: 948, widthPx: 600, heightPx: 280, fontSizesPx: [72, 64, 56, 48], anchor: "bottom" },
        endName: { ...END_NAME, x: 220, y: 640, widthPx: 640, heightPx: 150, fontSizesPx: [56, 48, 42], align: "center" },
        endPrice: { ...PRICE_LINE, x: 300, y: 800, widthPx: 480, heightPx: 56, fontSizesPx: [44, 38, 32], align: "center" },
        cta: { ...PILL, x: 360, y: 880, widthPx: 360, heightPx: 84, padXPx: 60, fontSizesPx: [40, 36, 32], align: "center" },
      },
    },
    // 1:1 · photo card centred on top, centred text below; everything inside the 108 px title-safe margin.
    square: {
      stylesheet: "square.css",
      textBoxes: {
        name: { ...HEADLINE, x: 140, y: 618, widthPx: 800, heightPx: 150, fontSizesPx: [56, 50, 44, 40], align: "center" },
        price: { ...PILL, x: 140, y: 790, widthPx: 800, heightPx: 72, padXPx: 34, fontSizesPx: [40, 36, 32, 28], align: "center" },
        slogan: { ...SLOGAN, x: 140, y: 618, widthPx: 800, heightPx: 260, fontSizesPx: [60, 54, 48, 42], align: "center" },
        endName: { ...END_NAME, x: 140, y: 456, widthPx: 800, heightPx: 130, fontSizesPx: [48, 42, 38], align: "center" },
        endPrice: { ...PRICE_LINE, x: 290, y: 596, widthPx: 500, heightPx: 50, fontSizesPx: [38, 34, 30], align: "center" },
        cta: { ...PILL, x: 390, y: 670, widthPx: 300, heightPx: 76, padXPx: 50, fontSizesPx: [36, 32, 28], align: "center" },
      },
    },
  },
};
