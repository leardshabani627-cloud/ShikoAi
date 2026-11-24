import { CurrencyCodeSchema, type CurrencyCode } from "@shikoai/core";

/** Symbols and local names shops print instead of an ISO code. Ambiguous ones ("kr", "L") are left out. */
const CURRENCY_ALIASES: Readonly<Record<string, string>> = {
  "€": "EUR",
  eur: "EUR",
  euro: "EUR",
  "$": "USD",
  us$: "USD",
  usd: "USD",
  "c$": "CAD",
  "ca$": "CAD",
  "a$": "AUD",
  "au$": "AUD",
  "£": "GBP",
  "¥": "JPY",
  "￥": "JPY",
  "₹": "INR",
  "₺": "TRY",
  "₩": "KRW",
  "r$": "BRL",
  "zł": "PLN",
  "kč": "CZK",
  "lekë": "ALL",
  leke: "ALL",
  lek: "ALL",
  "fr.": "CHF",
  ден: "MKD",
  дин: "RSD",
};

/** Turns what the page or the extraction says about the currency into a supported ISO code, or null. */
export function readCurrencyCode(value: string | null | undefined): CurrencyCode | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;

  const asCode = CurrencyCodeSchema.safeParse(trimmed.toUpperCase());
  if (asCode.success) return asCode.data;

  const alias = CURRENCY_ALIASES[trimmed.toLowerCase()];
  const fromAlias = CurrencyCodeSchema.safeParse(alias);
  return fromAlias.success ? fromAlias.data : null;
}
