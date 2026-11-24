import { z } from "zod";
import { CurrencyCodeSchema } from "./currency";

/** What ShikoAi knows about a product after reading its shop page. */
export const ProductSchema = z.object({
  /** The product page it was read from. */
  url: z.url(),
  name: z.string().trim().min(1),
  /** The price a buyer pays now (the sale price when discounted), in the currency's main unit. */
  price: z.number().finite().nonnegative(),
  currency: CurrencyCodeSchema,
  /** Product photos, best first: the largest photo of the product alone when the page has one. */
  images: z.array(z.url({ protocol: /^https?$/ })).min(1),
  /** A short description; empty when the page has none. */
  description: z.string(),
});

export type Product = z.infer<typeof ProductSchema>;
