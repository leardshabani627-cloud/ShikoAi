import { z } from "zod";
import { BrandColorSchema } from "./brand-color";
import { CurrencyCodeSchema } from "./currency";
import type { Product } from "./product";
import type { PromoCopy } from "./promo-copy";

/** http(s) for shop images; file: only for local samples (the asset step must allow it explicitly). */
const MediaUrlSchema = z.url({ protocol: /^(https?|file)$/ });

/** Collapses runs of whitespace (newlines, tabs) into single spaces. */
const DisplayTextSchema = (maxLength: number) =>
  z
    .string()
    .transform((text) => text.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(maxLength));

/**
 * Everything a scene template shows for one product. Text is plain text: templates escape it.
 * Long text is allowed; templates shrink, wrap or shorten it so it never overflows.
 */
export const SceneDataSchema = z.object({
  name: DisplayTextSchema(160),
  /** Amount in the currency's main unit, e.g. 19.99. */
  price: z.number().finite().nonnegative(),
  /** ISO 4217 code, e.g. "EUR". */
  currency: CurrencyCodeSchema,
  imageUrl: MediaUrlSchema,
  slogan: DisplayTextSchema(120),
  /** The shop's main colour as #RRGGBB. */
  brandColor: BrandColorSchema,
  logoUrl: MediaUrlSchema.optional(),
});

export type SceneData = z.infer<typeof SceneDataSchema>;
/** Input before validation, e.g. what a caller or a JSON file provides. */
export type SceneDataInput = z.input<typeof SceneDataSchema>;

/** Collapses whitespace and, when the text is longer than `max`, cuts it at a word and ends it with "…". */
function withinLength(text: string, max: number): string {
  const tidy = text.replace(/\s+/g, " ").trim();
  if (tidy.length <= max) return tidy;

  const cut = tidy.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * What the scene shows for one product: its name (cut to SceneData's 160 characters), price and
 * currency, the image (usually a local file: URL) and the copy's slogan and brand colour.
 */
export function sceneDataFrom(product: Product, copy: PromoCopy, imageUrl: string): SceneData {
  return SceneDataSchema.parse({
    name: withinLength(product.name, 160),
    price: product.price,
    currency: product.currency,
    imageUrl,
    slogan: copy.slogan,
    brandColor: copy.brandColor,
  });
}
