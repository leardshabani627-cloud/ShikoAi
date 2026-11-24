import { describe, expect, it } from "vitest";
import { getPlatformPreset, PLATFORM_PRESETS, PLATFORMS } from "./platform";
import { isInsideSafeArea, safeAreaEdgesCrossed, safeRect } from "./safe-area";

const tiktok = getPlatformPreset("tiktok");
const square = getPlatformPreset("square");

describe("platform presets", () => {
  it("covers TikTok, Reels and Shorts at 1080x1920 and the Instagram feed at 1080x1080, all 30 fps", () => {
    expect(PLATFORMS).toEqual(["tiktok", "reels", "shorts", "square"]);
    for (const id of ["tiktok", "reels", "shorts"] as const) {
      expect(PLATFORM_PRESETS[id]).toMatchObject({ aspect: "portrait", width: 1080, height: 1920, fps: 30 });
    }
    expect(square).toMatchObject({ aspect: "square", width: 1080, height: 1080, fps: 30 });
  });

  it("leaves a usable safe area and allows at least our 15 s on every platform", () => {
    for (const preset of Object.values(PLATFORM_PRESETS)) {
      const rect = safeRect(preset);
      expect(rect.width).toBeGreaterThan(preset.width / 2);
      expect(rect.height).toBeGreaterThan(preset.height / 3);
      expect(preset.maxDurationSec).toBeGreaterThanOrEqual(15);
    }
  });
});

describe("safeAreaEdgesCrossed", () => {
  it("accepts a box inside the safe area", () => {
    expect(isInsideSafeArea({ x: 180, y: 960, width: 600, height: 280 }, tiktok)).toBe(true);
  });

  it("names every edge a box crosses", () => {
    expect(safeAreaEdgesCrossed({ x: 60, y: 100, width: 960, height: 1800 }, tiktok)).toEqual([
      "top",
      "bottom",
      "left",
      "right",
    ]);
  });

  it("applies TikTok's wider button rail only below y 840", () => {
    const highAndWide = { x: 120, y: 300, width: 800, height: 400 };
    const lowAndWide = { x: 120, y: 900, width: 800, height: 200 };

    expect(safeAreaEdgesCrossed(highAndWide, tiktok)).toEqual([]);
    expect(safeAreaEdgesCrossed(lowAndWide, tiktok)).toEqual(["right"]);
  });

  it("keeps square text inside the 80% title-safe box", () => {
    expect(isInsideSafeArea({ x: 108, y: 108, width: 864, height: 864 }, square)).toBe(true);
    expect(safeAreaEdgesCrossed({ x: 100, y: 500, width: 200, height: 100 }, square)).toEqual(["left"]);
  });
});
