import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";
import type { TextBox } from "../../src/text-fit";

type Type = Pick<TextBox, "font" | "lineHeight" | "letterSpacingEm" | "maxLines" | "padEm" | "uppercase">;

// League Gothic is taller than its 0.92 line-height: 0.15 em of padding keeps its glyphs unclipped.
const POSTER: Type = { font: "league-gothic-400", uppercase: true, lineHeight: 0.92, padEm: 0.15 };
const END_POSTER: Type = { ...POSTER, lineHeight: 0.95, maxLines: 3 };
const PRICE: Type = { font: "archivo-black-400", lineHeight: 1, letterSpacingEm: -0.02, maxLines: 1, padEm: 0 };
const CHIP: Type = { font: "archivo-black-400", lineHeight: 1, maxLines: 1, padEm: 0 };
const BUTTON: Type = { ...CHIP, uppercase: true };

/** Strong colours and hard cuts: six shots in 10 s, condensed poster type, a big price badge. */
export const boldStyle: SceneStyle = {
  meta: {
    id: "bold",
    name: "Bold",
    description:
      "Loud and fast: hard cuts between strong colour blocks, huge condensed type and a big price badge. Suits sales, fashion, gadgets, snacks and young brands.",
  },
  // Not new URL(".", import.meta.url): bundlers such as Next's Turbopack read that as an asset to bundle.
  directory: path.dirname(fileURLToPath(import.meta.url)),
  durationSeconds: 10,
  ctaText: "Shop now",
  layouts: {
    // 9:16 · text in x 180–780; the price sits across a 560 px disc centred on (480, 970).
    portrait: {
      stylesheet: "portrait.css",
      textBoxes: {
        name: { ...POSTER, x: 180, y: 736, widthPx: 600, heightPx: 500, maxLines: 4, fontSizesPx: [160, 140, 120, 104, 92, 80], anchor: "bottom" },
        price: { ...PRICE, x: 245, y: 900, widthPx: 470, heightPx: 140, fontSizesPx: [132, 116, 100, 88, 76, 64, 54], align: "center" },
        slogan: { ...POSTER, x: 180, y: 640, widthPx: 600, heightPx: 600, maxLines: 5, fontSizesPx: [150, 130, 112, 96, 84, 72] },
        endName: { ...END_POSTER, x: 180, y: 790, widthPx: 600, heightPx: 246, fontSizesPx: [110, 96, 84, 72, 64] },
        endPrice: { ...CHIP, x: 180, y: 1046, widthPx: 600, heightPx: 84, padXPx: 28, fontSizesPx: [60, 52, 46, 40, 34] },
        cta: { ...BUTTON, x: 180, y: 1150, widthPx: 360, heightPx: 80, padXPx: 36, fontSizesPx: [36, 32, 28] },
      },
    },
    // 1:1 · text in x 140–940; the price disc (500 px) is centred on (540, 560).
    square: {
      stylesheet: "square.css",
      textBoxes: {
        name: { ...POSTER, x: 140, y: 440, widthPx: 800, heightPx: 520, maxLines: 4, fontSizesPx: [150, 130, 112, 96, 84, 72], anchor: "bottom" },
        price: { ...PRICE, x: 330, y: 495, widthPx: 420, heightPx: 130, fontSizesPx: [118, 104, 92, 80, 68, 58, 48], align: "center" },
        slogan: { ...POSTER, x: 140, y: 380, widthPx: 800, heightPx: 580, maxLines: 5, fontSizesPx: [130, 112, 96, 84, 72, 64] },
        endName: { ...END_POSTER, x: 520, y: 250, widthPx: 440, heightPx: 230, fontSizesPx: [96, 84, 72, 64, 56] },
        endPrice: { ...CHIP, x: 520, y: 500, widthPx: 440, heightPx: 76, padXPx: 24, fontSizesPx: [52, 46, 40, 34] },
        cta: { ...BUTTON, x: 520, y: 600, widthPx: 320, heightPx: 72, padXPx: 32, fontSizesPx: [32, 28, 26] },
      },
    },
  },
};
