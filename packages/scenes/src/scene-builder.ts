import { getPlatformPreset, type FrameAspect, type Platform, type SceneData } from "@shikoai/core";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertLayoutIsSafe } from "./layout-safety";
import { bringImageIntoScene, type AssetOptions } from "./scene-assets";
import type { SceneStyle } from "./scene-style";
import { buildSlotValues, type SceneAssetPaths } from "./scene-view";
import { getStyle } from "./style-registry";
import { inlineStylesheets } from "./stylesheet-inline";
import { fillTemplate } from "./template-fill";

export interface BuiltScene {
  /** Absolute path of the ready-to-render HyperFrames project. */
  sceneDir: string;
  style: SceneStyle;
}

/**
 * Writes a ready-to-render HyperFrames project for one product on one platform into `sceneDir`:
 * the style's files, the product image and logo as local files, and an index.html in the
 * platform's frame size with every slot filled (text escaped and fitted, price formatted).
 * Fails if the style would put text in the platform's unsafe area.
 * `data` must already be validated with SceneDataSchema.
 */
export async function buildScene(
  styleId: string,
  platform: Platform,
  data: SceneData,
  sceneDir: string,
  options: AssetOptions = {},
): Promise<BuiltScene> {
  const style = getStyle(styleId);
  const preset = getPlatformPreset(platform);
  assertLayoutIsSafe(style.layouts[preset.aspect], preset, styleId);
  const target = path.resolve(sceneDir);

  await mkdir(target, { recursive: true });
  await copyStyleFiles(style.directory, target);

  const assets = await bringAssetsIntoScene(data, target, options);
  const html = await readStyleHtml(style, preset.aspect);
  const filled = fillTemplate(html, buildSlotValues(data, assets, style, preset));
  await writeFile(path.join(target, "index.html"), filled, "utf8");

  return { sceneDir: target, style };
}

/**
 * The style's index.html with its stylesheets inlined (so HyperFrames embeds the fonts they name),
 * `format.css` standing for the layout stylesheet of this aspect.
 */
export async function readStyleHtml(style: SceneStyle, aspect: FrameAspect): Promise<string> {
  const html = await readFile(path.join(style.directory, "index.html"), "utf8");
  return inlineStylesheets(html, style.directory, { "format.css": style.layouts[aspect].stylesheet });
}

/** Assets and config only: no index.html (written filled), CSS (inlined), TypeScript or working data. */
async function copyStyleFiles(styleDir: string, target: string): Promise<void> {
  await cp(styleDir, target, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(styleDir, source);
      if (relative === "index.html" || /\.(ts|css)$/.test(relative)) return false;
      return !relative.split(path.sep).includes(".hyperframes");
    },
  });
}

async function bringAssetsIntoScene(
  data: SceneData,
  sceneDir: string,
  options: AssetOptions,
): Promise<SceneAssetPaths> {
  const productImage = await bringImageIntoScene(data.imageUrl, sceneDir, "product", options);
  if (!data.logoUrl) return { productImage };

  const logo = await bringImageIntoScene(data.logoUrl, sceneDir, "logo", options);
  return { productImage, logo };
}
