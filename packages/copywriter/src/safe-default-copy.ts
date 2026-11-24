import { PROMO_COPY_LIMITS, PromoCopySchema, type CopyLanguage, type Product, type PromoCopy, type Style } from "@shikoai/core";

/** Slogans that promise nothing about the product, for when no usable answer came back. */
const SAFE_SLOGANS: Record<CopyLanguage, string> = { sq: "Zbuloje tani", en: "Discover it now" };

/** A calm dark slate: white text on it stays readable in every style. */
export const SAFE_BRAND_COLOR = "#1F2937";

/**
 * Copy that is always valid and never claims anything: a neutral slogan, the product's own name as
 * the description, the calmest style and a neutral colour.
 */
export function safeDefaultCopy(product: Product, language: CopyLanguage, styles: readonly Style[]): PromoCopy {
  const styleId = styles.some((style) => style.id === "clean") ? "clean" : (styles[0]?.id ?? "clean");

  return PromoCopySchema.parse({
    slogan: SAFE_SLOGANS[language],
    shortDescription: shortenToLimit(product.name, PROMO_COPY_LIMITS.shortDescription),
    styleId,
    brandColor: SAFE_BRAND_COLOR,
  });
}

/** Whole words from the start of `text`, within the word and character limits. */
function shortenToLimit(text: string, limit: { words: number; characters: number }): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ").slice(0, limit.words);
  while (words.length > 1 && words.join(" ").length > limit.characters) words.pop();
  return words.join(" ").slice(0, limit.characters);
}
