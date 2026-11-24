import { z } from "zod";
import { isSupportedCurrency } from "./price-format";

/** An upper-case ISO 4217 code this runtime can format, e.g. "EUR". */
export const CurrencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, "Use an upper-case ISO 4217 code, e.g. EUR")
  .refine(isSupportedCurrency, "Unknown currency code");

export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;
