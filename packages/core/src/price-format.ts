/**
 * The locale whose conventions a shop selling in this currency expects:
 * EUR -> "19,99 €", USD -> "$19.99", JPY -> "￥1,980", ALL -> "1 980 Lekë".
 * Any other supported currency falls back to English conventions ("CA$19.99").
 */
const CURRENCY_LOCALES: Readonly<Record<string, string>> = {
  ALL: "sq-AL",
  AUD: "en-AU",
  BRL: "pt-BR",
  CAD: "en-CA",
  CHF: "de-CH",
  CNY: "zh-CN",
  CZK: "cs-CZ",
  DKK: "da-DK",
  EUR: "de-DE",
  GBP: "en-GB",
  HUF: "hu-HU",
  INR: "en-IN",
  JPY: "ja-JP",
  MKD: "mk-MK",
  MXN: "es-MX",
  NOK: "nb-NO",
  PLN: "pl-PL",
  RON: "ro-RO",
  RSD: "sr-RS",
  SEK: "sv-SE",
  TRY: "tr-TR",
  USD: "en-US",
};

const FALLBACK_LOCALE = "en-US";

/** ISO 4217 codes this runtime can format, e.g. "EUR". */
export function isSupportedCurrency(code: string): boolean {
  return Intl.supportedValuesOf("currency").includes(code);
}

/** The locale used to format prices in this currency. */
export function priceLocale(currency: string): string {
  return CURRENCY_LOCALES[currency] ?? FALLBACK_LOCALE;
}

/**
 * Formats a price the way shoppers in that currency read it. Spaces inside the result are
 * no-break spaces, so "19,99 €" never wraps between the number and the symbol.
 */
export function formatPrice(amount: number, currency: string): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`Price must be a finite amount of 0 or more, got ${amount}`);
  }
  if (!isSupportedCurrency(currency)) {
    throw new RangeError(`Unsupported currency: ${currency}`);
  }

  return new Intl.NumberFormat(priceLocale(currency), {
    style: "currency",
    currency,
  }).format(amount);
}
