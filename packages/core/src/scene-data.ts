import { z } from "zod";
import { BrandColorSchema } from "./brand-color";
import { CurrencyCodeSchema } from "./currency";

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
