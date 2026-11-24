const TRACKING_PARAMETERS = /^(utm_|fbclid$|gclid$|msclkid$|mc_|_ga$|ref$|ref_$)/i;

/**
 * The form of a product URL we scrape and cache by: http(s) only, no fragment, no tracking
 * parameters, lower-case host. Null when the input is not an http(s) URL.
 */
export function normalizeProductUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMETERS.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}
