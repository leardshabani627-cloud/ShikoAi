import { formatPrice, type SceneData } from "@shikoai/core";
import { inkOnBrandColor } from "./brand-ink";
import { escapeHtml, trustedHtml } from "./html-escape";
import type { SceneTextBoxes } from "./scene-style";
import type { SlotValue } from "./template-fill";
import { fitText, type FittedText, type TextBox } from "./text-fit";

/** Local paths of the scene's images, relative to the scene folder. */
export interface SceneAssetPaths {
  productImage: string;
  logo?: string;
}

/**
 * Everything a template's slots need, as plain text (the filler escapes it) plus one piece of
 * trusted markup (the logo). Long text is fitted to its box here; prices are formatted per currency.
 */
export function buildSlotValues(
  data: SceneData,
  assets: SceneAssetPaths,
  boxes: SceneTextBoxes,
): Record<string, SlotValue> {
  const priceText = formatPrice(data.price, data.currency);
  const price = fitPrice(priceText, boxes.price);
  const endPrice = fitPrice(priceText, boxes.endPrice);
  const name = fitText(data.name, boxes.name);
  const endName = fitText(data.name, boxes.endName);
  const slogan = fitText(data.slogan, boxes.slogan);

  return {
    name: name.text,
    nameFontPx: String(name.fontSizePx),
    nameMaxLines: String(name.maxLines),
    priceText,
    priceFontPx: String(price.fontSizePx),
    endPriceFontPx: String(endPrice.fontSizePx),
    slogan: slogan.text,
    sloganFontPx: String(slogan.fontSizePx),
    sloganMaxLines: String(slogan.maxLines),
    endName: endName.text,
    endNameFontPx: String(endName.fontSizePx),
    endNameMaxLines: String(endName.maxLines),
    productImage: assets.productImage,
    brandColor: data.brandColor.toUpperCase(),
    accentInk: inkOnBrandColor(data.brandColor),
    logoMarkup: { trusted: logoMarkup(assets.logo) },
  };
}

/** A price may shrink but is never shortened: a cut-off price would be a wrong price. */
function fitPrice(priceText: string, box: TextBox): FittedText {
  const fitted = fitText(priceText, box);
  if (!fitted.truncated) return fitted;

  throw new Error(`Price "${priceText}" is too long for the template, even at ${fitted.fontSizePx}px`);
}

function logoMarkup(logoPath: string | undefined) {
  if (!logoPath) return trustedHtml("");
  return trustedHtml(`<img id="end-logo" src="${escapeHtml(logoPath)}" alt="" />`);
}
