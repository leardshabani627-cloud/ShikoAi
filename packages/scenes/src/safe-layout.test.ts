import { getPlatformPreset, PLATFORMS, SceneDataSchema, type Platform } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { SAMPLE_PRODUCTS } from "../samples";
import { assertLayoutIsSafe, findUnsafeTextBoxes } from "./layout-safety";
import { TEXT_BOX_KEYS, type SceneStyle } from "./scene-style";
import { fitSceneTexts } from "./scene-view";
import { listStyles } from "./style-registry";
import { lineWidthPx, textHeightPx, textWidthPx } from "./text-fit";

const cases = listStyles().flatMap((style) => PLATFORMS.map((platform) => [style.meta.id, platform, style] as const));

describe.each(cases)("%s on %s", (_styleId: string, platform: Platform, style: SceneStyle) => {
  const preset = getPlatformPreset(platform);
  const layout = style.layouts[preset.aspect];

  it("keeps every text box inside the platform's safe area", () => {
    expect(findUnsafeTextBoxes(layout, preset)).toEqual([]);
  });

  it.each(SAMPLE_PRODUCTS.map((sample) => [sample.id, sample] as const))(
    "fits %s inside its boxes: no line wider, no block taller, so no text reaches the unsafe area",
    (_sampleId, sample) => {
      const fitted = fitSceneTexts(SceneDataSchema.parse(sample.data), style.ctaText, layout.textBoxes);

      for (const key of TEXT_BOX_KEYS) {
        const box = layout.textBoxes[key];
        for (const line of fitted[key].lines) {
          expect(lineWidthPx(line, box, fitted[key].fontSizePx)).toBeLessThanOrEqual(textWidthPx(box));
        }
        expect(textHeightPx(box, fitted[key])).toBeLessThanOrEqual(box.heightPx);
      }
    },
  );
});

describe("safe-area guard", () => {
  const clean = listStyles()[0];
  if (!clean) throw new Error("no styles");
  const tiktok = getPlatformPreset("tiktok");

  it("reports a box that reaches into TikTok's button rail", () => {
    const layout = {
      ...clean.layouts.portrait,
      textBoxes: { ...clean.layouts.portrait.textBoxes, slogan: { ...clean.layouts.portrait.textBoxes.slogan, widthPx: 760 } },
    };

    expect(findUnsafeTextBoxes(layout, tiktok)).toEqual([{ key: "slogan", edges: ["right"] }]);
  });

  it("reports a box under the status bar and refuses to build with it", () => {
    const layout = {
      ...clean.layouts.portrait,
      textBoxes: { ...clean.layouts.portrait.textBoxes, name: { ...clean.layouts.portrait.textBoxes.name, y: 120 } },
    };

    expect(findUnsafeTextBoxes(layout, tiktok)).toEqual([{ key: "name", edges: ["top"] }]);
    expect(() => assertLayoutIsSafe(layout, tiktok, "clean")).toThrow(/outside the TikTok safe area: name \(top\)/);
  });

  it("uses the 9:16 layout for TikTok, Reels and Shorts and the 1:1 layout for the feed", () => {
    expect(PLATFORMS.map((platform) => getPlatformPreset(platform).aspect)).toEqual([
      "portrait",
      "portrait",
      "portrait",
      "square",
    ]);
  });
});
