import { getPlatformPreset, SceneDataSchema, STYLE_IDS, VIDEO_DURATION_SECONDS, type FrameAspect, type Platform } from "@shikoai/core";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_PRODUCTS } from "../samples";
import { FONT_FACES, FONT_FAMILY_NAMES } from "./font-metrics";
import { readStyleHtml } from "./scene-builder";
import type { SceneStyle } from "./scene-style";
import { buildSlotValues } from "./scene-view";
import { getStyle, listStyles } from "./style-registry";
import { hasLinkedStylesheets } from "./stylesheet-inline";
import { fillTemplate } from "./template-fill";
import type { TextBox } from "./text-fit";

const THEME_TOKENS = [
  "--bg", "--fg", "--muted", "--surface", "--border", "--brand", "--accent", "--accent-2",
  "--font-display", "--font-body", "--font-mono", "--radius", "--space-1", "--space-2", "--space-3",
  "--dur-beat", "--ease-standard", "--ease-emphasis",
];
const ASPECTS: readonly FrameAspect[] = ["portrait", "square"];
const PLATFORMS_TO_FILL: readonly Platform[] = ["tiktok", "square"];

const read = (dir: string, file: string) => readFileSync(path.join(dir, file), "utf8");
const boxesOf = (style: SceneStyle, aspect: FrameAspect): TextBox[] => Object.values(style.layouts[aspect].textBoxes);

describe("style registry", () => {
  it("has exactly one style for every id in core, in the same order", () => {
    expect(listStyles().map((style) => style.meta.id)).toEqual([...STYLE_IDS]);
  });

  it("finds a style by id and names the known ones for an unknown id", () => {
    expect(getStyle("bold").meta.name).toBe("Bold");
    expect(() => getStyle("neon")).toThrow(/Unknown style "neon". Known styles: clean, bold, luxury/);
  });
});

describe.each(listStyles().map((style) => [style.meta.id, style] as const))("style %s", (_id: string, style: SceneStyle) => {
  it("is a HyperFrames project with a theme, a shared layout and one stylesheet per frame shape", () => {
    for (const file of ["index.html", "theme.css", "layout.css", "portrait.css", "square.css", "hyperframes.json"]) {
      expect(existsSync(path.join(style.directory, file))).toBe(true);
    }
  });

  it("defines all 18 HyperFrames theme tokens", () => {
    const theme = read(style.directory, "theme.css");
    for (const token of THEME_TOKENS) expect(theme).toContain(`${token}:`);
  });

  it("declares a root composition as long as the style says, within 10–15 s", () => {
    const html = read(style.directory, "index.html");
    expect(html).toContain(`data-duration="${style.durationSeconds}"`);
    expect(style.durationSeconds).toBeGreaterThanOrEqual(VIDEO_DURATION_SECONDS.min);
    expect(style.durationSeconds).toBeLessThanOrEqual(VIDEO_DURATION_SECONDS.max);
  });

  it("only uses fonts we have widths for", () => {
    for (const aspect of ASPECTS) {
      for (const box of boxesOf(style, aspect)) expect(FONT_FACES).toContain(box.font);
    }
  });

  it.each(ASPECTS)("builds %s with its CSS inline, so HyperFrames embeds every font its text uses", async (aspect) => {
    const html = await readStyleHtml(style, aspect);
    const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join("\n");

    expect(hasLinkedStylesheets(html)).toBe(false);
    expect(html).toContain(`data-source="${style.layouts[aspect].stylesheet}"`);
    for (const box of boxesOf(style, aspect)) {
      expect(inlineCss).toContain(`"${FONT_FAMILY_NAMES[box.font]}"`);
    }
  });

  const cases = SAMPLE_PRODUCTS.flatMap((sample) => PLATFORMS_TO_FILL.map((platform) => [sample.id, platform, sample] as const));
  it.each(cases)("fills completely with %s for %s, escaping its text", (_sampleId, platform, sample) => {
    const data = SceneDataSchema.parse(sample.data);
    const assets = { productImage: "assets/product.svg", logo: "assets/logo.svg" };
    const values = buildSlotValues(data, assets, style, getPlatformPreset(platform));
    const html = fillTemplate(read(style.directory, "index.html"), values);

    expect(html).not.toMatch(/\{\{/);
    expect(html).not.toContain(" & ");
  });
});
