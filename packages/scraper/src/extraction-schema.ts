import { z } from "zod";

/**
 * What we ask Firecrawl's structured extraction to fill in from a product page. Missing values are
 * null, never guessed; the reader turns this into a validated Product or a typed error.
 */
export const ExtractedProductSchema = z.object({
  isProductPage: z
    .boolean()
    .describe("true only when the page sells one specific product (not a category, search, cart or article)"),
  name: z.string().nullable().describe("the product's name as the shop shows it, without the shop's name"),
  price: z
    .number()
    .nullable()
    .describe("the price a buyer pays now, as a plain number (the sale price when discounted); null if none"),
  currency: z
    .string()
    .nullable()
    .describe("the price's currency as an ISO 4217 code such as EUR, USD, GBP or ALL; null if unknown"),
  description: z.string().nullable().describe("one to three sentences describing the product; null if none"),
  images: z
    .array(z.string())
    .describe(
      "absolute URLs of photos of this product, main photo first; no logos, icons, banners, payment badges or other products",
    ),
});

export type ExtractedProduct = z.infer<typeof ExtractedProductSchema>;

export const EXTRACTION_PROMPT =
  "Extract the one product this page sells: its name, the current price and currency, a short description and the URLs of its product photos (largest available version, main photo first). If the page does not sell one specific product, set isProductPage to false: a category, collection, search result or any page listing several products is not a product page, even when one product is featured.";

/** The same schema as JSON Schema, the form Firecrawl's JSON format takes. */
export const EXTRACTION_JSON_SCHEMA: Record<string, unknown> = z.toJSONSchema(ExtractedProductSchema);
