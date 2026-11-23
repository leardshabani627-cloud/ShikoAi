import { fileURLToPath } from "node:url";
import type { SceneStyle } from "../../src/scene-style";

/** Strong colours and hard cuts: six shots in 10 s, condensed poster type, a big price badge. */
export const boldStyle: SceneStyle = {
  meta: {
    id: "bold",
    name: "Bold",
    description:
      "Loud and fast: hard cuts between strong colour blocks, huge condensed type and a big price badge. Suits sales, fashion, gadgets, snacks and young brands.",
  },
  directory: fileURLToPath(new URL(".", import.meta.url)),
  durationSeconds: 10,
  textBoxes: {
    // Shot 2: bottom-anchored at y 1236, under the product thumbnail.
    name: {
      widthPx: 600,
      font: "league-gothic-400",
      uppercase: true,
      maxHeightPx: 480,
      maxLines: 4,
      fontSizesPx: [160, 140, 120, 104, 92, 80],
      lineHeight: 0.92,
    },
    // Shot 4: one line across the middle of the 560 px badge disc.
    price: {
      widthPx: 470,
      font: "archivo-black-400",
      maxLines: 1,
      fontSizesPx: [132, 116, 100, 88, 76, 64, 54],
      lineHeight: 1,
      letterSpacingEm: -0.02,
    },
    // Shot 5: from y 640 down to at most y 1230.
    slogan: {
      widthPx: 600,
      font: "league-gothic-400",
      uppercase: true,
      maxHeightPx: 560,
      maxLines: 5,
      fontSizesPx: [150, 130, 112, 96, 84, 72],
      lineHeight: 0.92,
    },
    // End card: from y 790, ending above the price chip at y 1036.
    endName: {
      widthPx: 600,
      font: "league-gothic-400",
      uppercase: true,
      maxHeightPx: 210,
      maxLines: 3,
      fontSizesPx: [110, 96, 84, 72, 64],
      lineHeight: 0.95,
    },
    // Price chip: 600 px minus 2 × 28 px padding.
    endPrice: { widthPx: 544, font: "archivo-black-400", maxLines: 1, fontSizesPx: [64, 56, 48, 42, 36], lineHeight: 1 },
  },
};
