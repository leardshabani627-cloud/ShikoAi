import { formatPrice, type PlatformPreset, type SceneData } from "@shikoai/core";
import { inkOnBrandColor } from "./brand-ink";
import { escapeHtml, trustedHtml } from "./html-escape";
import type { SceneStyle, SceneTextBoxes, TextBoxKey } from "./scene-style";
import { sceneCssVariables } from "./scene-vars";
import type { SlotValue } from "./template-fill";
import { fitText, type FittedText, type TextBox } from "./text-fit";

/** Local paths of the scene's images, relative to the scene folder. */
export interface SceneAssetPaths {
  productImage: string;
  logo?: string;
}

/** Fits every text of a product into a layout's boxes. */
export function fitSceneTexts(
  data: SceneData,
  ctaText: string,
  boxes: SceneTextBoxes,
): Record<TextBoxKey, FittedText> {
  const priceText = formatPrice(data.price, data.currency);
  return {
    name: fitText(data.name, boxes.name),
    price: fitWhole("Price", priceText, boxes.price),
    slogan: fitText(data.slogan, boxes.slogan),
    endName: fitText(data.name, boxes.endName),
    endPrice: fitWhole("Price", priceText, boxes.endPrice),
    cta: fitWhole("Button text", ctaText, boxes.cta),
  };
}

/**
 * Everything a template's slots need for one product on one platform: plain text (the filler
 * escapes it), the image path, and two pieces of trusted markup (the layout's CSS variables and
 * the logo). Long text is fitted to its box; the price is formatted per currency.
 */
export function buildSlotValues(
  data: SceneData,
  assets: SceneAssetPaths,
  style: SceneStyle,
  preset: PlatformPreset,
): Record<string, SlotValue> {
  const boxes = style.layouts[preset.aspect].textBoxes;
  const fitted = fitSceneTexts(data, style.ctaText, boxes);
  const brandColor = data.brandColor.toUpperCase();

  return {
    name: fitted.name.text,
    priceText: fitted.price.text,
    slogan: fitted.slogan.text,
    endName: fitted.endName.text,
    ctaText: fitted.cta.text,
    productImage: assets.productImage,
    frameWidth: String(preset.width),
    frameHeight: String(preset.height),
    sceneVars: {
      trusted: sceneCssVariables({ preset, boxes, fitted, brandColor, brandInk: inkOnBrandColor(brandColor) }),
    },
    logoMarkup: { trusted: logoMarkup(assets.logo) },
  };
}

/** Prices and button text may shrink but are never shortened: a cut-off price would be a wrong price. */
function fitWhole(what: string, text: string, box: TextBox): FittedText {
  const fitted = fitText(text, box);
  if (!fitted.truncated) return fitted;

  throw new Error(`${what} "${text}" is too long for the template, even at ${fitted.fontSizePx}px`);
}

function logoMarkup(logoPath: string | undefined) {
  if (!logoPath) return trustedHtml("");
  return trustedHtml(`<img id="end-logo" src="${escapeHtml(logoPath)}" alt="" />`);
}
