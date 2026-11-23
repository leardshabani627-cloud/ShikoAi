import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";

/** Dark and slow: one long camera move, gold hairlines, serif type, crossfades. 14 s. */
export const luxuryStyle: SceneStyle = {
  meta: {
    id: "luxury",
    name: "Luxury",
    description:
      "Dark and slow: one long camera move, gold hairlines, serif type and soft crossfades. Suits jewellery, watches, fragrance, premium cosmetics and anything high-end.",
  },
  directory: fileURLToPath(new URL(".", import.meta.url)),
  durationSeconds: 14,
  textBoxes: {
    // Under the photo frame: y 1056 to at most 1248.
    name: {
      widthPx: 600,
      font: "playfair-display-700",
      maxHeightPx: 176,
      fontSizesPx: [60, 54, 48, 42, 38],
      lineHeight: 1.12,
      letterSpacingEm: 0.005,
    },
    // Gold tag: 600 px minus 2 × 36 px padding, letter-spaced capitals.
    price: {
      widthPx: 528,
      font: "inter-400",
      uppercase: true,
      letterSpacingEm: 0.16,
      maxLines: 1,
      fontSizesPx: [44, 38, 34, 30],
      lineHeight: 1,
    },
    // Italic Playfair is narrower than the upright widths measured here, so this errs wide.
    slogan: {
      widthPx: 600,
      font: "playfair-display-400",
      maxHeightPx: 196,
      maxLines: 4,
      fontSizesPx: [60, 54, 48, 42],
      lineHeight: 1.15,
    },
    // End card: from y 632, ending above y 840 where TikTok's buttons widen.
    endName: {
      widthPx: 640,
      font: "playfair-display-700",
      maxHeightPx: 120,
      fontSizesPx: [52, 46, 40, 36],
      lineHeight: 1.12,
    },
    // Centred, 480 px wide: x 300–780.
    endPrice: {
      widthPx: 480,
      font: "inter-400",
      uppercase: true,
      letterSpacingEm: 0.16,
      maxLines: 1,
      fontSizesPx: [36, 32, 28, 24],
      lineHeight: 1,
    },
  },
};
