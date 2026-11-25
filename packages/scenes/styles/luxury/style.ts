import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";
import type { TextBox } from "../../src/text-fit";

type Type = Pick<TextBox, "font" | "lineHeight" | "letterSpacingEm" | "maxLines" | "padEm" | "uppercase">;

const SERIF_BOLD: Type = { font: "playfair-display-700", lineHeight: 1.12, letterSpacingEm: 0.005 };
// Italic Playfair is narrower than the upright widths measured here, so this errs wide.
const SERIF_ITALIC: Type = { font: "playfair-display-400", lineHeight: 1.15, maxLines: 4 };
const LABEL: Type = { font: "inter-400", uppercase: true, letterSpacingEm: 0.16, lineHeight: 1, maxLines: 1 };
const TAG: Type = { ...LABEL, padEm: 0 };
const BUTTON: Type = { ...TAG, letterSpacingEm: 0.22 };

/** Dark and slow: one long camera move, gold hairlines, serif type, crossfades. 14 s. */
export const luxuryStyle: SceneStyle = {
  meta: {
    id: "luxury",
    name: "Luxury",
    description:
      "Dark and slow: one long camera move, gold hairlines, serif type and soft crossfades. Suits jewellery, watches, fragrance, premium cosmetics and anything high-end.",
  },
  // Not new URL(".", import.meta.url): bundlers such as Next's Turbopack read that as an asset to bundle.
  directory: path.dirname(fileURLToPath(import.meta.url)),
  durationSeconds: 14,
  ctaText: "Discover",
  layouts: {
    // 9:16 · text under the framed photo in x 180–780; end card centred, name above y 840.
    portrait: {
      stylesheet: "portrait.css",
      textBoxes: {
        name: { ...SERIF_BOLD, x: 180, y: 1050, widthPx: 600, heightPx: 198, fontSizesPx: [60, 54, 48, 42, 38] },
        price: { ...TAG, x: 180, y: 1080, widthPx: 600, heightPx: 96, padXPx: 36, fontSizesPx: [44, 38, 34, 30] },
        slogan: { ...SERIF_ITALIC, x: 180, y: 1040, widthPx: 600, heightPx: 208, fontSizesPx: [60, 54, 48, 42] },
        endName: { ...SERIF_BOLD, x: 220, y: 632, widthPx: 640, heightPx: 150, fontSizesPx: [52, 46, 40, 36], align: "center" },
        endPrice: { ...LABEL, x: 300, y: 806, widthPx: 480, heightPx: 48, fontSizesPx: [36, 32, 28, 24], align: "center" },
        cta: { ...BUTTON, x: 390, y: 890, widthPx: 300, heightPx: 76, padXPx: 48, fontSizesPx: [28, 26, 24], align: "center" },
      },
    },
    // 1:1 · editorial two columns: the framed photo left, text right in x 610–940.
    square: {
      stylesheet: "square.css",
      textBoxes: {
        name: { ...SERIF_BOLD, x: 610, y: 330, widthPx: 330, heightPx: 280, fontSizesPx: [52, 46, 40, 36, 32] },
        price: { ...TAG, x: 610, y: 640, widthPx: 330, heightPx: 80, padXPx: 28, fontSizesPx: [30, 26, 24, 22] },
        slogan: { ...SERIF_ITALIC, x: 610, y: 330, widthPx: 330, heightPx: 400, maxLines: 5, fontSizesPx: [52, 46, 40, 36] },
        endName: { ...SERIF_BOLD, x: 190, y: 450, widthPx: 700, heightPx: 120, fontSizesPx: [48, 42, 38, 34], align: "center" },
        endPrice: { ...LABEL, x: 290, y: 596, widthPx: 500, heightPx: 46, fontSizesPx: [32, 28, 26, 24], align: "center" },
        cta: { ...BUTTON, x: 390, y: 670, widthPx: 300, heightPx: 70, padXPx: 44, fontSizesPx: [26, 24, 22], align: "center" },
      },
    },
  },
};
