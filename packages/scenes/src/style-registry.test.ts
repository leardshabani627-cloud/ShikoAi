import { SceneDataSchema, VIDEO_DURATION_SECONDS } from "@shikoai/core";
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
import type { TextBox } from "./text-fit";
import { fillTemplate } from "./template-fill";

const THEME_TOKENS = [
  "--bg", "--fg", "--muted", "--surface", "--border", "--brand", "--accent", "--accent-2",
  "--font-display", "--font-body", "--font-mono", "--radius", "--space-1", "--space-2", "--space-3",
  "--dur-beat", "--ease-standard", "--ease-emphasis",
];

const read = (dir: string, file: string) => readFileSync(path.join(dir, file), "utf8");
const boxesOf = (style: SceneStyle): TextBox[] => Object.values(style.textBoxes);

describe("style registry", () => {
  it("lists clean, bold and luxury, each id once", () => {
    expect(listStyles().map((style) => style.meta.id)).toEqual(["clean", "bold", "luxury"]);
  });

  it("finds a style by id and names the known ones for an unknown id", () => {
    expect(getStyle("bold").meta.name).toBe("Bold");
    expect(() => getStyle("neon")).toThrow(/Unknown style "neon". Known styles: clean, bold, luxury/);
  });
});

describe.each(listStyles().map((style) => [style.meta.id, style] as const))("style %s", (_id: string, style: SceneStyle) => {
  it("is a HyperFrames project with its own index, theme and layout", () => {
    for (const file of ["index.html", "theme.css", "layout.css", "hyperframes.json"]) {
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
    for (const box of boxesOf(style)) expect(FONT_FACES).toContain(box.font);
  });

  it("builds with its CSS inline, so HyperFrames embeds every font its text uses", async () => {
    const html = await readStyleHtml(style);
    const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join("\n");

    expect(hasLinkedStylesheets(html)).toBe(false);
    for (const box of boxesOf(style)) {
      expect(inlineCss).toContain(`"${FONT_FAMILY_NAMES[box.font]}"`);
    }
  });

  it.each(SAMPLE_PRODUCTS.map((sample) => [sample.id, sample] as const))(
    "fills completely with %s, escaping its text",
    (_sampleId, sample) => {
      const data = SceneDataSchema.parse(sample.data);
      const html = fillTemplate(
        read(style.directory, "index.html"),
        buildSlotValues(data, { productImage: "assets/product.svg", logo: "assets/logo.svg" }, style.textBoxes),
      );

      expect(html).not.toMatch(/\{\{/);
      expect(html).not.toContain(" & ");
    },
  );
});
