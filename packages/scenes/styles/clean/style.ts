import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";

/** White and minimal: one product card, a soft zoom, calm fades. 12 s. */
export const cleanStyle: SceneStyle = {
  meta: {
    id: "clean",
    name: "Clean",
    description:
      "White and minimal: one product card, a soft slow zoom, calm fades. Suits beauty, home, tech and everyday products.",
  },
  directory: fileURLToPath(new URL(".", import.meta.url)),
  durationSeconds: 12,
  textBoxes: {
    // 600 px wide, between the photo (ends y 940) and the price badge (starts y 1150).
    name: {
      widthPx: 600,
      font: "inter-700",
      maxHeightPx: 168,
      fontSizesPx: [64, 56, 50, 44],
      lineHeight: 1.08,
      letterSpacingEm: -0.025,
    },
    // Badge content: 600 px minus 2 × 38 px padding, one line.
    price: { widthPx: 524, font: "inter-700", maxLines: 1, fontSizesPx: [48, 42, 36, 30], lineHeight: 1 },
    slogan: {
      widthPx: 600,
      font: "inter-700",
      maxHeightPx: 268,
      maxLines: 4,
      fontSizesPx: [72, 64, 56, 48],
      lineHeight: 1.05,
      letterSpacingEm: -0.03,
    },
    // End card name: y 640 to at most 780, above the band where TikTok's buttons widen.
    endName: {
      widthPx: 640,
      font: "inter-700",
      maxHeightPx: 140,
      fontSizesPx: [56, 48, 42],
      lineHeight: 1.1,
      letterSpacingEm: -0.02,
    },
    // Centred, 480 px wide: x 300–780.
    endPrice: { widthPx: 480, font: "inter-400", maxLines: 1, fontSizesPx: [44, 38, 32], lineHeight: 1 },
  },
};
