import { z } from "zod";

export const PriceSchema = z.object({
  amount: z.number().nonnegative(),
  /** ISO 4217 code, e.g. "EUR". */
  currency: z.string().length(3),
});

export type Price = z.infer<typeof PriceSchema>;

/** What ShikoAi knows about a product after reading its shop page. */
export const ProductSchema = z.object({
  url: z.url(),
  title: z.string().min(1),
  description: z.string().optional(),
  brand: z.string().optional(),
  price: PriceSchema.optional(),
  imageUrls: z.array(z.url()),
});

export type Product = z.infer<typeof ProductSchema>;
