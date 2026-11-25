# @shikoai/scraper

Reads one product page with the official Firecrawl JS SDK and returns a validated `Product` from `@shikoai/core`:
`{ url, name, price, currency, images, description }`. It never throws: every read ends in a product or a typed error.

## API

```ts
import { createFileScrapeCache, createFirecrawlPageSource, createProductReader } from "@shikoai/scraper";

const reader = createProductReader({
  source: createFirecrawlPageSource(apiKey),               // the caller reads FIRECRAWL_API_KEY
  cache: createFileScrapeCache({ dir: ".cache/scraper" }), // optional: 24 h per URL
});

const result = await reader.read("https://shop.example.com/products/runner");
if (result.ok) result.product;           // { url, name, price: 89.9, currency: "EUR", images: [best, ...], description }
else result.error;                       // { code: "NOT_A_PRODUCT" | "NO_PRICE" | "BLOCKED" | "TIMEOUT" | "FAILED", message, url }
```

`createProductReader` implements the `ProductReader` port from core, so the pipeline can take any reader (or a fake in tests).

## How a page is read

1. **URL.** http(s) only; fragments and tracking parameters (`utm_*`, `fbclid`, `gclid`, …) are dropped, so the same product caches once. A link that is itself a listing (`/collections/mens`, `/product-category/x`, `/search`, `/shop`) is `NOT_A_PRODUCT` at once, before the cache and Firecrawl: the extraction would pick the grid's first product.
2. **Cache.** A hit younger than 24 h is returned with `fromCache: true` and costs no Firecrawl credit. Products, `NOT_A_PRODUCT` and `NO_PRICE` are cached; `BLOCKED`, `TIMEOUT` and `FAILED` are tried again next time.
3. **Firecrawl.** One `scrape` call with structured JSON extraction using our schema (`extraction-schema.ts`, sent as JSON Schema) plus the page's image list and metadata. `proxy: "auto"` retries blocked pages with a stealth proxy; 60 s per page.
4. **Validation.** The extraction is parsed with Zod, the currency is turned into an ISO code (`€` → EUR, `Lekë` → ALL, ambiguous `kr` is refused), and the result is parsed with `ProductSchema`.
5. **Best image.** Candidates are the photos the extraction named as this product's (product-only), then `og:image`, then every page image. Logos, icons, SVGs, payment badges and banners are dropped. Each candidate's size is read from its first 64 KB (PNG, JPEG, GIF, WebP headers); tiny images and strips are dropped. Order: product-only first, largest first.

## Errors

| Code | When |
| --- | --- |
| `NOT_A_PRODUCT` | Not one product for sale (category, search, article), HTTP 404/410, no usable photo, or not an http(s) URL |
| `NO_PRICE` | A product, but no price, a price of 0, or no currency we can read |
| `BLOCKED` | The shop refused: HTTP 401/403/429/451/503, bot protection, or Firecrawl doesn't support the site |
| `TIMEOUT` | The page or the Firecrawl job took too long |
| `FAILED` | Anything else (bad API key, no credits, network); the message says what |

## CLI

```sh
pnpm scrape <product-url>          # prints the Product or the typed error as JSON; cached 24 h
pnpm scrape <product-url> --fresh  # skips the cache
pnpm scrape:check                  # the five real pages in scripts/real-product-pages.ts; passes at 4 of 5
```

The scripts read `FIRECRAWL_API_KEY` from the root `.env` (copy `.env.example`). The cache lives in `.cache/scraper/` (git-ignored). Every uncached read spends Firecrawl credits.

## Real pages (2026-11-24)

`pnpm scrape:check --fresh` gave 4 of 5, each with the right name, price and photo:

| Platform | Result |
| --- | --- |
| Shopify (Allbirds) | Men's Tree Runner NZ · 70 USD · 2000×2000 product photo |
| WooCommerce (.strandberg*) | Boden Standard N2.6T · 1424 USD · 2558×3200 product photo |
| Magento (Webkul store) | PrestaShop module · 49 USD · 1120×880 product screenshot |
| Etsy | `BLOCKED`: Firecrawl's stealth proxy is turned away too |
| Kaufland.de | Lavazza Top Class · 19.35 EUR · 1024×1024 product photo |

Found on the way and fixed: Allbirds' old Tree Runners URL redirects to a category page, and the extraction picked the first product of the grid. A redirect to a listing page is now `NOT_A_PRODUCT`, and the prompt says a listing is never a product page. Helly Hansen (Magento) was blocked like Etsy; an "enhanced" proxy retry hung for 13 minutes, so the reader now gives up after 120 s with `TIMEOUT`.

## Known gaps

- Image URLs come from shop pages and are fetched to measure them: block private and loopback addresses (SSRF) before this runs on a server (TODO in `image-measure.ts`).
- Prices are read as shown to Firecrawl's crawler, which may be in a different country than the shopper.

## Depends on

- `@shikoai/core`
- `@mendable/firecrawl-js`, `zod`
