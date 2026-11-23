# @shikoai/scraper

Reads a product page from an online shop and returns a `Product` (from `@shikoai/core`).

**Status:** scaffold only, nothing exported yet.

## Plan

- Use the Firecrawl JS SDK (`@mendable/firecrawl-js`) to fetch the page and extract structured fields: title, description, brand, price and image URLs.
- Validate the result with `ProductSchema` before returning it. Never return unvalidated data.
- The caller reads `FIRECRAWL_API_KEY` and passes the key in. The package never reads environment variables itself.

## Depends on

- `@shikoai/core`
- `@mendable/firecrawl-js`
- `zod`
