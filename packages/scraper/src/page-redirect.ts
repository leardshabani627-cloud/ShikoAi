/** Paths of pages that list products (Shopify collections, WooCommerce categories, search, ...). */
const LISTING_PATH = /\/(collections?|categor(y|ies)|product-category|catalog|c|search|shop|sale)(\/|$)/i;
/** Paths that hold one product, even inside a collection (Shopify: /collections/x/products/y). */
const PRODUCT_PATH = /\/(products?|p|dp|listing|item|itm|artikel)(\/|$)|\.html$/i;

/**
 * A link that is itself a listing: the path ends at a collection, category or search, optionally
 * after a locale (/en-us/collections/mens, /product-category/guitars/, /search, /shop). Stricter than
 * LISTING_PATH, because a product link may well contain /shop/ or /c/ further up.
 */
const LISTING_LINK =
  /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:(?:collections?|categor(?:y|ies)|product-category|catalog)(?:\/[^/]+){0,2}|search|shop|sale)\/?$/i;

/** True for a link to a page that lists products rather than one product. */
export function isListingUrl(url: string): boolean {
  const parsed = parseHttpUrl(url);
  return parsed !== null && LISTING_LINK.test(parsed.pathname) && !PRODUCT_PATH.test(parsed.pathname);
}

/**
 * Where a scrape actually ended up, when the shop redirected. Shops send discontinued products to
 * a category; the extraction then sees a grid of products and may pick one, so a redirect to a
 * listing page means the requested product is gone.
 */
export function describeRedirect(requestedUrl: string, finalUrl: string | undefined): {
  finalUrl: string;
  toListing: boolean;
} {
  const final = parseHttpUrl(finalUrl);
  const requested = parseHttpUrl(requestedUrl);
  if (!final || !requested || final.host !== requested.host) return { finalUrl: requestedUrl, toListing: false };
  if (final.pathname === requested.pathname) return { finalUrl: requestedUrl, toListing: false };

  const toListing = LISTING_PATH.test(final.pathname) && !PRODUCT_PATH.test(final.pathname);
  return { finalUrl: final.href, toListing };
}

function parseHttpUrl(raw: string | undefined): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
